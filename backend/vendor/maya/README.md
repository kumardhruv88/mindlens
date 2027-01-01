Parts of [Maya 2 Native](https://github.com/MayaResearch/maya2-native) (commit c6b3768, Apache-2.0, see LICENSE).
Only the model definition, checkpoint loader, depth decoder and text normaliser are copied, unchanged.
The reference engine keeps long-lived threads and CUDA graphs, which ZeroGPU does not allow, so
`companion/voice.py` has its own generation loop.
