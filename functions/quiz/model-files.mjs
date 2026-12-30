// The speech model: OpenAI's Whisper small, English only, in 8 bits. Named by
// its commit and each file by its hash, so it can't change under us.
export const MODEL = {
  host: "https://huggingface.co",
  repo: "onnx-community/whisper-small.en",
  commit: "482fb8ba081b6e906f92efe103622316b2a0cc69",
  files: {
    "config.json":
      "8825c4174cb86f94d9fa67614942f8aa17bfbbdf2fae5426d4adfd0bc5893c43",
    "generation_config.json":
      "5490747ca976d6b3765280a0697d66489020c2afa6e754244d9cd093e1639331",
    "preprocessor_config.json":
      "a6a76d28c93edb273669eb9e0b0636a2bddbb1272c3261e47b7ca6dfdbac1b8d",
    "tokenizer.json":
      "5eb60cec1e77aeeb6869a2bb5a8e01a84c3fe5d072d75369343021fe6f5310d0",
    "tokenizer_config.json":
      "93879c3dccdd4b976f709acd85b44778873f30c275e67026f30ca1e4c975230c",
    "onnx/encoder_model_quantized.onnx":
      "dae677b93ca77f911d858238e277026fa8f95a94cb899ea443ec78ee62726edf",
    "onnx/decoder_model_merged_quantized.onnx":
      "29132c41903c252d0f2b9e59ee1e7d75f7d0b64d37f3e36d1ecc4a1a1af62953",
  },
};
