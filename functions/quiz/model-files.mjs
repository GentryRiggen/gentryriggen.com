// The speech model: OpenAI's Whisper large v3 turbo, in 8 bits. (Small
// misheard too many of a child's short answers.) Named by
// its commit and each file by its hash, so it can't change under us.
export const MODEL = {
  host: "https://huggingface.co",
  repo: "onnx-community/whisper-large-v3-turbo",
  commit: "20ccdf3fb3c2a33b7f66a4da0ce50b4b1c2db0c0",
  files: {
    "config.json":
      "35cd83669f75bc2867f3b3a4461850392d5e308cd6ea951c3700539883c28df1",
    "generation_config.json":
      "16f95291d2f47c944d3c2b19390bba7965666555c1ea2a0bdc850d1fab45612f",
    "preprocessor_config.json":
      "7ccc62c6f2765af1f3b46c00c9b5894426835a05021c8b9c01eecb6dfb542711",
    "tokenizer.json":
      "6d8cbd7cd0d8d5815e478dac67b85a26bbe77c1f5e0c6d76d1ce2abc0e5f21ca",
    "tokenizer_config.json":
      "844b642c73a91359722f47b35705f7174686df33d252695d8572cf9ac03a6389",
    "onnx/encoder_model_quantized.onnx":
      "d2f853dc3254fdc0079f55dd4433ea716ac98ec5574d3b475f288f2a77cebba9",
    "onnx/decoder_model_merged_quantized.onnx":
      "61481bd3be3a445d5a4b9070e8f8b2c6cc4fbbbbdc9f0e7ed048a132b8b84e0d",
  },
};
