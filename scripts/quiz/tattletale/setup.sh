#!/bin/bash
# Fetches what Gran's voice is made with (about 8 GB) into
# ~/.cache/tattletale-voice: only files, each the very one named here, and no
# code from a model's own page. ./README.md says what they are.
set -euo pipefail
home="$HOME/.cache/tattletale-voice"

get() { # folder, repository@revision, file, sha256 (or - for a small text file)
  local to="$home/$1/$3"
  mkdir -p "$(dirname "$to")"
  if [ ! -s "$to" ]; then
    curl -fL --retry 3 -o "$to.part" \
      "https://huggingface.co/${2%@*}/resolve/${2#*@}/$3"
    mv "$to.part" "$to"
  fi
  [ "$4" = - ] || echo "$4  $to" | shasum -a 256 -c -
}

maya=maya-research/maya1@b1b9b38ca9decbfcfd6c98ea93dd502bfd0f9572
for file in config.json generation_config.json special_tokens_map.json \
  tokenizer_config.json model.safetensors.index.json; do
  get maya1 $maya $file -
done
get maya1 $maya tokenizer.json \
  6c5e5b1d89b7e3738e5a5a4f93c326d8f3292ea83f9c560b8dbb6d66fb851973
get maya1 $maya model-00001-of-00002.safetensors \
  f1dae409f70c5beb92916662c6bc389b9b235ac8aa5edd19a4dcb87e37a73074
get maya1 $maya model-00002-of-00002.safetensors \
  df22e9a90c1bea262250982640b119e6020474736991da482cb6ed56dd23d045

snac=hubertsiuzdak/snac_24khz@d73ad176a12188fcf4f360ba3bf2c2fbbe8f58ec
get snac $snac config.json -
get snac $snac pytorch_model.bin \
  4b8164cc6606bfa627f1a784734c1e539891518f1191ed9194fe1e3b9b4bff40

alike=anton-l/wav2vec2-base-superb-sv@eb0be47779dda10620d068ab579fca970ee7e417
get alike $alike config.json -
get alike $alike preprocessor_config.json -
get alike $alike pytorch_model.bin \
  dca2df146a2340fa99af66baee448b42560e73f2e4f10dc507eb5982987e0f7a

if [ ! -x "$home/venv/bin/python3" ]; then
  "${PYTHON:-python3}" -m venv "$home/venv"
  "$home/venv/bin/python3" -m pip install --quiet torch==2.16.0 \
    transformers==5.27.1 snac==1.2.1 soundfile==0.14.0 numpy==2.6.0
fi
echo "Ready: npm run voices:tattletale"
