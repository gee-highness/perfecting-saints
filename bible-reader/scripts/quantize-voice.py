"""Shrinks a Piper voice ~4x by storing Conv weights as int8 (per-channel) with DequantizeLinear nodes.
Compute stays fp32, so speed is unchanged and quality is essentially preserved.
Usage: python3 scripts/quantize-voice.py in.onnx out.onnx   (needs: pip install onnx numpy)
"""
import onnx, numpy as np, sys
from onnx import numpy_helper, helper, TensorProto
src, dst = sys.argv[1], sys.argv[2]
m = onnx.load(src)
print('opset', [(o.domain, o.version) for o in m.opset_import])
inits = {i.name: i for i in m.graph.initializer}
new_nodes, remove, add_init = [], set(), []
count = 0; saved = 0
for n in list(m.graph.node):
    if n.op_type in ('Conv', 'ConvTranspose'):
        w_name = n.input[1]
        if w_name in inits:
            W = numpy_helper.to_array(inits[w_name]).astype(np.float32)
            if W.size < 1024: continue
            axis = 0 if n.op_type == 'Conv' else 1           # output-channel axis
            red = tuple(i for i in range(W.ndim) if i != axis)
            scale = np.maximum(np.abs(W).max(axis=red, keepdims=True) / 127.0, 1e-8).astype(np.float32)
            q = np.clip(np.round(W / scale), -127, 127).astype(np.int8)
            qn, sn, dn = w_name + '_q', w_name + '_s', w_name + '_dq'
            add_init += [numpy_helper.from_array(q, qn), numpy_helper.from_array(scale.reshape(-1), sn)]
            new_nodes.append(helper.make_node('DequantizeLinear', [qn, sn], [dn], axis=axis, name=w_name + '_dql'))
            n.input[1] = dn; remove.add(w_name); count += 1; saved += W.nbytes - q.nbytes
m.graph.initializer.extend(add_init)
keep = [i for i in m.graph.initializer if i.name not in remove]
del m.graph.initializer[:]; m.graph.initializer.extend(keep)
nodes = list(m.graph.node); del m.graph.node[:]; m.graph.node.extend(new_nodes + nodes)   # DQ nodes first (topological)
onnx.save(m, dst); print('quantized convs', count, 'saved MB', round(saved/1e6, 1))
