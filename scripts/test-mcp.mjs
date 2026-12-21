/**
 * Tests the standalone stdio MCP server with the official MCP SDK client.
 * Requires: npm run build:mcp
 * Run:  npm run test:mcp
 */

import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const entry = path.join(root, "mcp-server", "dist", "stdio.js");

function jsonContent(result) {
  assert.ok(result && Array.isArray(result.content), "expected content array");
  assert.equal(result.content[0].type, "text");
  return JSON.parse(result.content[0].text);
}

async function main() {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [entry],
    cwd: root,
    stderr: "pipe",
  });

  const client = new Client({ name: "bhargavi-test-client", version: "1.0.0" });
  await client.connect(transport);
  console.log("MCP stdio test");

  try {
    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name).sort();
    for (const expected of [
      "list_services",
      "get_service_details",
      "get_contact_info",
      "get_pricing_guide",
      "get_service_recommendations",
      "submit_enquiry",
    ]) {
      assert.ok(names.includes(expected), `missing tool ${expected}`);
    }
    console.log(`  ✓ tools/list exposes ${names.length} tools`);

    const listing = jsonContent(await client.callTool({ name: "list_services", arguments: {} }));
    assert.equal(listing.count, 18);
    assert.ok(listing.services.every((s) => s.moq && s.turnaround && s.url));
    console.log("  ✓ list_services returns the 18-service catalog with MOQ/turnaround");

    const details = jsonContent(
      await client.callTool({
        name: "get_service_details",
        arguments: { slug: "packaging-cardboard-bulk-printing" },
      }),
    );
    assert.equal(details.slug, "packaging-cardboard-bulk-printing");
    assert.match(details.moq, /500\+/);
    assert.match(details.whatsapp, /^https:\/\/wa\.me\/919441230700\?text=/);
    console.log("  ✓ get_service_details returns specs and a WhatsApp deep link");

    const missing = await client.callTool({ name: "get_service_details", arguments: { slug: "does-not-exist" } });
    assert.equal(missing.isError, true);
    console.log("  ✓ unknown slug returns an MCP tool error");

    const recs = jsonContent(
      await client.callTool({
        name: "get_service_recommendations",
        arguments: { useCase: "I need cardboard boxes for my skincare brand" },
      }),
    );
    assert.ok(recs.recommendedServices.some((s) => s.slug === "packaging-cardboard-bulk-printing"));
    console.log("  ✓ get_service_recommendations maps use cases to services");

    const contact = jsonContent(await client.callTool({ name: "get_contact_info", arguments: {} }));
    assert.equal(contact.phone, "+919441230700");
    assert.equal(contact.email, "bhargavi.designprint@gmail.com");
    console.log("  ✓ get_contact_info returns business details");

    const pricing = jsonContent(await client.callTool({ name: "get_pricing_guide", arguments: {} }));
    assert.match(pricing.minimumOrderQuantity, /500\+/);
    console.log("  ✓ get_pricing_guide returns MOQ and payment terms");

    const resources = await client.listResources();
    const uris = resources.resources.map((r) => r.uri).sort();
    assert.deepEqual(uris, ["contact://info", "pricing://guide", "services://catalog"]);
    const catalog = await client.readResource({ uri: "services://catalog" });
    const parsed = JSON.parse(catalog.contents[0].text);
    assert.equal(parsed.length, 18);
    console.log("  ✓ resources list/read work (catalog has 18 entries)");

    console.log("\nMCP stdio tests passed.");
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error("\nMCP stdio test failed:", err);
  process.exitCode = 1;
});
