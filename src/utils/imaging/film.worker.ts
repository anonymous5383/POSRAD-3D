import { loadParts } from "./model";
import { render } from "./render";
import type { Exam, Attempt, Chart } from "../../data/exams";
self.onmessage = async ({
  data,
}: {
  data: {
    e: Exam;
    a: Attempt;
    c: Chart;
    id: number;
    noise?: boolean;
    high?: boolean;
    parts?: import("./model").Part[];
    anatomy?: Record<
      string,
      { visible?: boolean; visibleXRay?: boolean; density?: number }
    >;
  };
}) => {
  try {
    const { e, a, c, id } = data;
    const requestedAsset = e.asset ?? e.region;
    const asset = requestedAsset === 'chest' ? 'chest-custom' : requestedAsset;
    const loadedParts = data.parts ?? await loadParts(asset);
    // Guided and free exposures pass a posed snapshot from the active patient
    // model. Do not filter or substitute female anatomy here: the model
    // snapshot is the single source of truth for her radiograph.
    const parts = loadedParts;
    const f = render(
      e,
      a,
      c,
      parts,
      data.high ? 1360 : 680,
      data.anatomy,
      data.noise,
    );
    self.postMessage(
      { id, f },
      { transfer: [f.pixels.buffer, f.mask.buffer, f.edge.buffer] },
    );
  } catch {
    self.postMessage({ id: data.id, error: true });
  }
};
