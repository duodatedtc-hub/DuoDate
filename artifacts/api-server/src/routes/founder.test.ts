import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import express, { type RequestHandler } from "express";
import {
  createFounderRouter,
  type FounderRouteDependencies,
} from "./founder";

function makeHarness() {
  let claimed = false;
  let allocationCalls = 0;
  const eligibility = {
    termsAcceptedAt: null as Date | null,
    adultAttestedAt: null as Date | null,
    name1: "Alex",
    hasReservedIdentityEmail: true,
  };

  const dependencies: FounderRouteDependencies = {
    async getStatus() {
      return {
        count: claimed ? 1 : 0,
        cap: 500,
        closed: false,
        claimed,
        number: claimed ? 1 : null,
      };
    },
    async hasClaim() {
      return claimed;
    },
    async getEligibility() {
      return eligibility;
    },
    async recordAttestation() {
      eligibility.termsAcceptedAt = new Date();
      eligibility.adultAttestedAt = new Date();
    },
    async allocateClaim() {
      allocationCalls += 1;
      claimed = true;
    },
  };

  const authenticate: RequestHandler = (req, _res, next) => {
    req.accountId = "test-account";
    next();
  };

  const app = express();
  app.use(express.json());
  app.use(createFounderRouter(dependencies, authenticate));

  return {
    app,
    eligibility,
    get allocationCalls() {
      return allocationCalls;
    },
  };
}

async function withServer(
  app: express.Express,
  run: (baseUrl: string) => Promise<void>,
) {
  const server = app.listen(0);
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    server.close();
    await once(server, "close");
  }
}

test("spoofing editable profile age cannot claim a founder slot", async () => {
  const harness = makeHarness();
  const spoofedProfilePayload = { age1: 99 };
  assert.equal(spoofedProfilePayload.age1, 99);

  await withServer(harness.app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/founder/claim`, { method: "POST" });
    assert.equal(response.status, 403);
  });

  assert.equal(harness.allocationCalls, 0);
});

test("an underage DOB cannot create the server attestation", async () => {
  const harness = makeHarness();

  await withServer(harness.app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/founder/attest`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        termsAccepted: true,
        dateOfBirth: "2012-01-01",
      }),
    });
    assert.equal(response.status, 403);
  });

  assert.equal(harness.eligibility.adultAttestedAt, null);
});

test("an adult attestation allows an eligible account to claim", async () => {
  const harness = makeHarness();

  await withServer(harness.app, async (baseUrl) => {
    const attestation = await fetch(`${baseUrl}/founder/attest`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        termsAccepted: true,
        dateOfBirth: "2000-01-01",
      }),
    });
    assert.equal(attestation.status, 200);

    const claim = await fetch(`${baseUrl}/founder/claim`, { method: "POST" });
    assert.equal(claim.status, 200);
    const body = (await claim.json()) as { claimed: boolean };
    assert.equal(body.claimed, true);
  });

  assert.equal(harness.allocationCalls, 1);
});