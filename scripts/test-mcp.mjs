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

const STATEMENTS = {
  moq: "Minimum order quantity varies depending on the product and specifications.",
  turnaround: "Production and delivery timelines are confirmed in the quotation.",
  pricing: "Pricing depends on quantity, material, GSM, size, printing and finishing requirements.",
};

function jsonContent(result) {
  assert.ok(result && Array.isArray(result.content), "expected content array");
  assert.equal(result.content[0].type, "text");
  return JSON.parse(result.content[0].text);
}

function assertNoOldClaims(value, label) {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  assert.ok(!/500\+|500 pieces|3 days/i.test(text), `${label} must not contain old MOQ/turnaround claims`);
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
    assert.equal(listing.categories.length, 6);
    assert.equal(listing.serviceArea, "Andhra Pradesh and Telangana");
    assert.ok(listing.services.every((s) => s.category && s.categoryName && s.moq && s.turnaround && s.url));
    assert.ok(listing.services.every((s) => s.moq === STATEMENTS.moq && s.turnaround === STATEMENTS.turnaround));
    assert.deepEqual(listing.statements, STATEMENTS);
    assert.match(listing.productionNote, /production partners/);
    assertNoOldClaims(listing, "list_services");
    console.log("  ✓ list_services returns the 18-service catalog in six categories with approved wording");

    const details = jsonContent(
      await client.callTool({
        name: "get_service_details",
        arguments: { slug: "packaging-cardboard-bulk-printing" },
      }),
    );
    assert.equal(details.slug, "packaging-cardboard-bulk-printing");
    assert.equal(details.category, "packaging-labels");
    assert.equal(details.categoryName, "Packaging & Labels");
    assert.match(details.categoryUrl, /\/services\/packaging-labels$/);
    assert.equal(details.moq, STATEMENTS.moq);
    assert.equal(details.turnaround, STATEMENTS.turnaround);
    assert.equal(details.pricing, STATEMENTS.pricing);
    assert.match(details.whatsapp, /^https:\/\/wa\.me\/919441230700\?text=/);
    assert.match(details.productionNote, /production partners/);
    assert.ok(Array.isArray(details.faqs) && details.faqs.length >= 3, "get_service_details should include service-specific FAQs");
    assert.ok(details.faqs.some((f) => /packaging-cardboard-bulk-printing|boxes/i.test(f.question + f.answer)));
    assertNoOldClaims(details, "get_service_details");
    console.log("  ✓ get_service_details returns category, approved guidance and a WhatsApp deep link");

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
    assert.ok(!recs.recommendedServices.some((s) => s.slug === "visiting-card-printing"));
    const rigid = jsonContent(
      await client.callTool({
        name: "get_service_recommendations",
        arguments: { useCase: "rigid boxes for a cosmetics brand" },
      }),
    );
    assert.ok(!rigid.recommendedServices.some((s) => s.slug === "id-cards"));
    const unknown = jsonContent(
      await client.callTool({
        name: "get_service_recommendations",
        arguments: { useCase: "quantum flux capacitor" },
      }),
    );
    assert.equal(unknown.count, 0);
    assert.match(unknown.nextStep, /list_services/);
    console.log("  ✓ get_service_recommendations maps use cases without false positives or arbitrary fallbacks");

    const contact = jsonContent(await client.callTool({ name: "get_contact_info", arguments: {} }));
    assert.equal(contact.phone, "+919441230700");
    assert.equal(contact.email, "rakesh@wedobulkprinting.in");
    assert.equal(contact.serviceArea, "Andhra Pradesh and Telangana");
    assert.match(contact.productionNote, /production partners/);
    console.log("  ✓ get_contact_info returns business details");

    const pricing = jsonContent(await client.callTool({ name: "get_pricing_guide", arguments: {} }));
    assert.equal(pricing.minimumOrderQuantity, STATEMENTS.moq);
    assert.equal(pricing.productionAndDeliveryTimelines, STATEMENTS.turnaround);
    assert.equal(pricing.pricing, STATEMENTS.pricing);
    assert.equal(pricing.serviceArea, "Andhra Pradesh and Telangana");
    assert.match(pricing.productionNote, /production partners/);
    assertNoOldClaims(pricing, "get_pricing_guide");
    console.log("  ✓ get_pricing_guide returns approved MOQ, timeline and pricing guidance");

    const resources = await client.listResources();
    const uris = resources.resources.map((r) => r.uri).sort();
    assert.deepEqual(uris, ["contact://info", "pricing://guide", "services://catalog"]);
    const catalog = await client.readResource({ uri: "services://catalog" });
    const parsed = JSON.parse(catalog.contents[0].text);
    assert.equal(parsed.length, 18);
    assert.ok(parsed.every((p) => p.categoryName && p.moq === STATEMENTS.moq && p.pricing === STATEMENTS.pricing));
    assertNoOldClaims(parsed, "services://catalog");
    const pricingResource = JSON.parse((await client.readResource({ uri: "pricing://guide" })).contents[0].text);
    assert.equal(pricingResource.minimumOrderQuantity, STATEMENTS.moq);
    console.log("  ✓ resources list/read work (catalog has 18 entries with approved wording)");

    console.log("\nMCP stdio tests passed.");
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error("\nMCP stdio test failed:", err);
  process.exitCode = 1;
});
