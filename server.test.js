/* global process */
import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import { app } from "./server/index.js";

const { state } = vi.hoisted(() => {
  // Must run before imports so env.js reads deterministic values.
  delete process.env.P_COL;
  delete process.env.B_COL;
  delete process.env.C_COL;

  function makeModel(name) {
    function Model(data = {}) {
      Object.assign(this, data);
      this.markModified = vi.fn();
      this.save = vi.fn(async () => this);
      Model.instances.push(this);
    }
    Model._modelName = name;
    Model.instances = [];
    Model.findOne = vi.fn();
    return Model;
  }

  return {
    state: {
      models: {
        Buildings: makeModel("Buildings"),
        Campuses: makeModel("Campuses"),
        CollegePOI: makeModel("CollegePOI"),
      },
      connect: vi.fn(() => Promise.resolve()),
      schemaDefinitions: [],
      modelCalls: [],
    },
  };
});

vi.mock("dotenv", () => ({
  default: { config: vi.fn(() => ({})) },
}));

vi.mock("mongoose", () => ({
  default: {
    Schema: class Schema {
      constructor(definition, options) {
        this.definition = definition;
        this.options = options;
        state.schemaDefinitions.push({ definition, options });
      }
    },
    model: vi.fn((name, _schema, collection) => {
      state.modelCalls.push({ name, collection });
      return state.models[name];
    }),
    connect: state.connect,
  },
}));

// Replace real rate limiting with a no-op middleware that records its config,
// so requests stay deterministic and limiter wiring can still be asserted.
vi.mock("express-rate-limit", () => ({
  default: vi.fn(options => {
    const middleware = (_req, _res, next) => next();
    middleware._rateLimitOptions = options;
    return middleware;
  }),
}));

beforeEach(() => {
  for (const model of Object.values(state.models)) {
    model.findOne.mockReset();
    model.instances.length = 0;
  }
});

function makeDoc(data) {
  return {
    ...data,
    markModified: vi.fn(),
    save: vi.fn(async () => undefined),
  };
}

function collectLayers(handler, out = []) {
  const stack = handler && handler.stack;
  if (!Array.isArray(stack)) return out;
  for (const layer of stack) {
    out.push(layer);
    collectLayers(layer.handle, out);
    if (layer.route && Array.isArray(layer.route.stack)) {
      for (const routeLayer of layer.route.stack) out.push(routeLayer);
    }
  }
  return out;
}

describe("BUNav API (pure refactor parity)", () => {
  it("keeps the raw FeatureCollection schema and collection fallbacks", () => {
    expect(state.schemaDefinitions[0]).toEqual({
      definition: {
        type: { type: String, enum: ["FeatureCollection"], required: true },
        features: { type: Array, required: true },
      },
      options: { strict: false },
    });
    expect(state.modelCalls.map(({ name, collection }) => [name, collection])).toEqual([
      ["Buildings", undefined],
      ["Campuses", undefined],
      ["CollegePOI", "college_poi"],
    ]);
  });

  it("serves the health check", async () => {
    const res = await request(app).get("/");
    expect(res.status).toBe(200);
    expect(res.text).toBe("🚀 BUNav API is running");
  });

  describe("GET /api/buildings", () => {
    it("returns the FeatureCollection on success", async () => {
      const fc = {
        type: "FeatureCollection",
        features: [{ type: "Feature", properties: { original_id: 1 }, geometry: null }],
      };
      state.models.Buildings.findOne.mockResolvedValue(fc);

      const res = await request(app).get("/api/buildings");

      expect(res.status).toBe(200);
      expect(res.body).toEqual(fc);
      expect(state.models.Buildings.findOne).toHaveBeenCalledWith({});
    });

    it("returns the empty FeatureCollection shape when not found", async () => {
      state.models.Buildings.findOne.mockResolvedValue(null);

      const res = await request(app).get("/api/buildings");

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ type: "FeatureCollection", features: [] });
    });
  });

  describe("GET /api/campuses", () => {
    it("returns the FeatureCollection on success", async () => {
      const fc = { type: "FeatureCollection", features: [] };
      state.models.Campuses.findOne.mockResolvedValue(fc);

      const res = await request(app).get("/api/campuses");

      expect(res.status).toBe(200);
      expect(res.body).toEqual(fc);
    });

    it("returns the empty FeatureCollection shape when not found", async () => {
      state.models.Campuses.findOne.mockResolvedValue(null);

      const res = await request(app).get("/api/campuses");

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ type: "FeatureCollection", features: [] });
    });
  });

  describe("GET /api/college-poi", () => {
    it("returns the FeatureCollection on success", async () => {
      const fc = { type: "FeatureCollection", features: [{ type: "Feature" }] };
      state.models.CollegePOI.findOne.mockResolvedValue(fc);

      const res = await request(app).get("/api/college-poi");

      expect(res.status).toBe(200);
      expect(res.body).toEqual(fc);
    });

    it("returns the empty FeatureCollection shape when not found", async () => {
      state.models.CollegePOI.findOne.mockResolvedValue(null);

      const res = await request(app).get("/api/college-poi");

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ type: "FeatureCollection", features: [] });
    });
  });

  describe("POST /api/college-poi", () => {
    it("returns 400 when feature is missing", async () => {
      const res = await request(app).post("/api/college-poi").send({});

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: "Feature is required" });
      expect(state.models.CollegePOI.findOne).not.toHaveBeenCalled();
    });

    it("creates a new collection doc when none exists", async () => {
      const feature = { type: "Feature", properties: { label: "New POI" }, geometry: null };
      state.models.CollegePOI.findOne.mockResolvedValue(null);

      const res = await request(app).post("/api/college-poi").send({ feature });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ success: true, feature });
      const created = state.models.CollegePOI.instances.at(-1);
      expect(created).toBeDefined();
      expect(created.features).toEqual([feature]);
      expect(created.save).toHaveBeenCalledTimes(1);
    });

    it("pushes the feature and marks the array modified on an existing doc", async () => {
      const existingFeature = { type: "Feature", properties: { label: "Old" } };
      const feature = { type: "Feature", properties: { label: "New" } };
      const doc = makeDoc({ type: "FeatureCollection", features: [existingFeature] });
      state.models.CollegePOI.findOne.mockResolvedValue(doc);

      const res = await request(app).post("/api/college-poi").send({ feature });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ success: true, feature });
      expect(doc.features).toEqual([existingFeature, feature]);
      expect(doc.markModified).toHaveBeenCalledWith("features");
      expect(doc.save).toHaveBeenCalledTimes(1);
      expect(doc.markModified.mock.invocationCallOrder[0])
        .toBeLessThan(doc.save.mock.invocationCallOrder[0]);
    });
  });

  describe("PATCH /api/buildings/:originalId/info", () => {
    it("updates the matching feature's info by numeric original_id", async () => {
      const doc = makeDoc({
        type: "FeatureCollection",
        features: [
          { type: "Feature", properties: { original_id: 1, info: "old" } },
          { type: "Feature", properties: { original_id: 2, info: "keep" } },
        ],
      });
      state.models.Buildings.findOne.mockResolvedValue(doc);

      const res = await request(app)
        .patch("/api/buildings/1/info")
        .send({ info: "new info" });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ success: true, updatedFeature: doc.features[0] });
      expect(res.body.updatedFeature.properties.info).toBe("new info");
      expect(doc.features[1].properties.info).toBe("keep");
      expect(doc.markModified).toHaveBeenCalledWith("features");
      expect(doc.save).toHaveBeenCalledTimes(1);
      expect(doc.markModified.mock.invocationCallOrder[0])
        .toBeLessThan(doc.save.mock.invocationCallOrder[0]);
    });

    it("returns 404 when the buildings collection doc is missing", async () => {
      state.models.Buildings.findOne.mockResolvedValue(null);

      const res = await request(app)
        .patch("/api/buildings/1/info")
        .send({ info: "x" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: "Buildings collection not found" });
    });

    it("returns 404 when no feature has that original_id", async () => {
      const doc = makeDoc({ type: "FeatureCollection", features: [] });
      state.models.Buildings.findOne.mockResolvedValue(doc);

      const res = await request(app)
        .patch("/api/buildings/1/info")
        .send({ info: "x" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: "Building not found" });
      expect(doc.markModified).not.toHaveBeenCalled();
      expect(doc.save).not.toHaveBeenCalled();
    });
  });

  it("attaches both rate limiters with the original configuration", () => {
    const router = app.router || app._router;
    const layers = collectLayers(router);
    const options = layers
      .map(layer => layer.handle && layer.handle._rateLimitOptions)
      .filter(Boolean);

    const windowMs = 15 * 60 * 1000;
    expect(options).toContainEqual({
      windowMs,
      max: 200,
      message: { error: "Too many requests from this IP, please try again after 15 minutes" },
      standardHeaders: true,
      legacyHeaders: false,
    });
    expect(options).toContainEqual({
      windowMs,
      max: 30,
      message: {
        error: "Too many database modification requests. Please wait a while before trying again."
      },
      standardHeaders: true,
      legacyHeaders: false,
    });
    // The same post/patch limiter is mounted on PATCH buildings and POST college-poi.
    expect(options.filter(opts => opts.max === 30)).toHaveLength(2);
  });
});
