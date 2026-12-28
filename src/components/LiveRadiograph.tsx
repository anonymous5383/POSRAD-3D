import {poseProjection} from '../scenes/poseProjection'
import {usePatientPose} from '../store/patientPose'
import { useEffect, useRef, useState } from "react";
import { Download, RotateCcw } from "lucide-react";
import { useRoom } from "../store/room";
import type { Film } from "../utils/imaging/render";

type Tone = "None" | "Gamma" | "Log Scale";

/** A compact, live synthetic film view. It uses the same projection worker as exposure review. */
export function LiveRadiograph() {
  const study = useRoom((s) => s.study);
  const setup = useRoom((s) => s.setup);
  const anatomy = useRoom((s) => s.anatomyOverrides);
  const [posed,setPosed]=useState(false)
  const revision=usePatientPose(s=>posed?s.revision:0)
  const canvas = useRef<HTMLCanvasElement>(null);
  const [film, setFilm] = useState<Film | null>(null);
  const [exportStatus, setExportStatus] = useState("");
  const [tone, setTone] = useState<Tone>("None");
  const [negative, setNegative] = useState(false);
  const [flip, setFlip] = useState(false);
  const [cross, setCross] = useState(true);
  const [noise, setNoise] = useState(true);
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(1);
  const [gamma, setGamma] = useState(1);

  useEffect(() => {
    if (!study) return;
    let worker: Worker | undefined;
    const timer = window.setTimeout(() => {
      worker = new Worker(
        new URL("../utils/imaging/film.worker.ts", import.meta.url),
        { type: "module" },
      );
      worker.onmessage = (event) =>
        setFilm(event.data.error ? null : (event.data.f as Film));
      worker.postMessage({
        e: study.e,
        a: { ...study.a, setup },
        c: study.chart,
        anatomy,
        parts:posed?poseProjection(useRoom.getState().data.plane):undefined,
        noise,
        id: Date.now(),
      });
    }, 120);
    return () => {
      window.clearTimeout(timer);
      worker?.terminate();
    };
  }, [study?.e, study?.a, study?.chart, setup, anatomy, noise,posed,revision]);

  function draw(target: HTMLCanvasElement, film: Film) {
    const context = target.getContext("2d");
    if (!context) return;
    const flipped = film.flip !== flip;
    const image = context.createImageData(film.w, film.h);
    for (let y = 0; y < film.h; y++)
      for (let x = 0; x < film.w; x++) {
        const i = y * film.w + x;
        const source = y * film.w + (flipped ? film.w - 1 - x : x);
        let value = (film.pixels[source] - 0.5) * contrast + 0.5 + brightness;
        if (tone === "Gamma") value = Math.pow(Math.max(0, value), 1 / gamma);
        if (tone === "Log Scale")
          value = Math.log1p(9 * Math.max(0, value)) / Math.log(10);
        if (negative) value = 1 - value;
        value = Math.max(0, Math.min(1, value));
        const output = film.mask[source] ? Math.round(value * 255) : 0;
        image.data[4 * i] =
          image.data[4 * i + 1] =
          image.data[4 * i + 2] =
            output;
        image.data[4 * i + 3] = 255;
      }
    context.putImageData(image, 0, 0);
    if (cross) {
      context.save();
      context.strokeStyle = "#57f0d5";
      context.lineWidth = Math.max(1, film.w / 500);
      context.beginPath();
      context.moveTo(film.w / 2, 0);
      context.lineTo(film.w / 2, film.h);
      context.moveTo(0, film.h / 2);
      context.lineTo(film.w, film.h / 2);
      context.stroke();
      context.restore();
    }
    const marker = setup.marker;
    if (marker) {
      const x = film.w / 2 + (flipped ? -marker.x : marker.x) / film.cm;
      const y = film.h / 2 - marker.y / film.cm;
      context.translate(x, y);
      const scale = Math.max(film.w, film.h) / 680;
      context.scale(scale, scale);
      context.fillStyle = negative ? "#fff" : "#050505";
      context.fillRect(-10, -15, 20, 30);
      context.fillStyle = negative ? "#000" : "#fff";
      context.font = "bold 18px sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(marker.side, 0, 0);
      context.resetTransform();
    }
  }
  useEffect(() => {
    if (canvas.current && film) draw(canvas.current, film);
  }, [
    film,
    tone,
    negative,
    flip,
    cross,
    noise,
    brightness,
    contrast,
    gamma,
    setup.marker,
    study?.e.field,
  ]);

  if (!study) return null;
  const reset = () => {
    setTone("None");
    setNegative(false);
    setFlip(false);
    setCross(true);
    setNoise(true);
    setBrightness(0);
    setContrast(1);
    setGamma(1);
  };
  const save = (high: boolean) => {
    if (!film) return;
    if (!high) return download(film);
    setExportStatus("Rendering…");
    const worker = new Worker(
      new URL("../utils/imaging/film.worker.ts", import.meta.url),
      { type: "module" },
    );
    const finish = (result?: Film) => {
      worker.terminate();
      setExportStatus(result ? "" : "Export failed");
      if (result) download(result);
    };
    worker.onmessage = (event) => finish(event.data.f);
    worker.onerror = () => finish();
    worker.postMessage({
      e: study.e,
      a: { ...study.a, setup },
      c: study.chart,
      anatomy,
      noise,
      parts:posed?poseProjection(useRoom.getState().data.plane):undefined,
      high,
      id: Date.now(),
    });

    function download(result: Film) {
      const output = document.createElement("canvas");
      output.width = result.w;
      output.height = result.h;
      draw(output, result);
      output.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = study!.e.id + (high ? "-high" : "-quick") + ".png";
        link.click();
        URL.revokeObjectURL(url);
      }, "image/png");
    }
  };
  return (
    <section className="live-radiograph" aria-label="Live X-ray preview">
      <div className="live-film-head">
        <h3>X-ray image preview</h3>
        <span>{film ? "Live synthetic view" : "Rendering…"}</span>
      </div>
      <label><input type="checkbox" checked={posed} onChange={e=>setPosed(e.target.checked)}/> Project current 3D pose</label>
      {posed&&<p className="subtext">Experimental skeleton and lung projection. Compare both images after exposure. Scores use the exam rubric.</p>}
      <div className="live-film-body">
        {film ? (
          <canvas
            ref={canvas}
            width={film.w}
            height={film.h}
            aria-label={study.e.name + " live synthetic radiograph"}
          />
        ) : (
          <div className="live-film-wait">Preparing projection…</div>
        )}
        <div className="live-film-actions">
          <label>
            <input
              type="checkbox"
              checked={negative}
              onChange={(e) => setNegative(e.target.checked)}
            />{" "}
            Negative
          </label>
          <label>
            <input
              type="checkbox"
              checked={flip}
              onChange={(e) => setFlip(e.target.checked)}
            />{" "}
            Flip
          </label>
          <label>
            <input
              type="checkbox"
              checked={cross}
              onChange={(e) => setCross(e.target.checked)}
            />{" "}
            Crosshair
          </label>
          <label>
            <input
              type="checkbox"
              checked={noise}
              onChange={(e) => setNoise(e.target.checked)}
            />{" "}
            Noise
          </label>
        </div>
      </div>
      <label className="live-tone">
        Tone curve
        <select value={tone} onChange={(e) => setTone(e.target.value as Tone)}>
          <option>None</option>
          <option>Gamma</option>
          <option>Log Scale</option>
        </select>
      </label>
      {tone === "Gamma" && (
        <label className="live-adjust">
          Gamma{" "}
          <input
            aria-label="Gamma"
            type="range"
            min="0.4"
            max="2.4"
            step="0.05"
            value={gamma}
            onChange={(e) => setGamma(+e.target.value)}
          />
          {gamma.toFixed(2)}
        </label>
      )}
      <label className="live-adjust">
        Brightness{" "}
        <input
          type="range"
          min="-0.35"
          max="0.35"
          step="0.01"
          value={brightness}
          onChange={(e) => setBrightness(+e.target.value)}
        />
      </label>
      <label className="live-adjust">
        Contrast{" "}
        <input
          type="range"
          min="0.4"
          max="2.4"
          step="0.05"
          value={contrast}
          onChange={(e) => setContrast(+e.target.value)}
        />
      </label>
      <div className="live-film-footer">
        <button
          className="small-action"
          disabled={!film}
          onClick={() => save(false)}
        >
          <Download size={14} /> Quick PNG
        </button>
        <button
          className="small-action"
          disabled={!film || exportStatus === "Rendering…"}
          onClick={() => save(true)}
        >
          <Download size={14} /> {exportStatus || "Full PNG"}
        </button>
        <button
          className="small-action"
          onClick={reset}
          aria-label="Reset image adjustments"
        >
          <RotateCcw size={14} /> Reset
        </button>
      </div>
    </section>
  );
}
