const { env, pipeline } = require("@huggingface/transformers");
const fs = require("fs");
const [, , repo, dtype, threads] = process.argv;
env.cacheDir = "/tmp/models";
const rss = () => Math.round(process.memoryUsage().rss / 1e6);
const peak = () => Number(/VmHWM:\s+(\d+)/.exec(fs.readFileSync("/proc/self/status", "utf8"))[1] / 1e3).toFixed(0);
(async () => {
  let t = Date.now();
  await pipeline("automatic-speech-recognition", repo, { device: "cpu", dtype });
  console.log(repo, dtype, "download+load ms", Date.now() - t);
  t = Date.now();
  const listen = await pipeline("automatic-speech-recognition", repo, {
    device: "cpu", dtype, session_options: { intraOpNumThreads: +threads, interOpNumThreads: 1 } });
  console.log("load again ms", Date.now() - t, "rss MB", rss(), "peak MB", peak());
  const wav = fs.readFileSync("/tmp/jfk.wav");
  const at = wav.indexOf("data") + 8;
  const pcm = new Int16Array(wav.buffer.slice(wav.byteOffset + at, wav.byteOffset + at + ((wav.length - at) & ~1)));
  const jfk = Float32Array.from(pcm, (v) => v / 32768);
  const long = (s) => Float32Array.from({ length: s * 16000 }, (_, i) => jfk[i % jfk.length]);
  const more = repo.endsWith(".en") ? {} : { language: "en", task: "transcribe" };
  for (const s of [2, 2, 5, 11, 20, 29, 45]) {
    t = Date.now();
    const { text } = await listen(long(s), { ...more, do_sample: false, num_beams: 1, max_new_tokens: 20 + Math.min(30, s) * 10,
      ...(s > 30 && { chunk_length_s: 30, stride_length_s: 5 }) });
    console.log(`${s}s clip: ${Date.now() - t} ms, words ${text.trim().split(/\s+/).length}, peak MB ${peak()}`);
  }
})();
