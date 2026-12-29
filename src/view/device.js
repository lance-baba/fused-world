import { grain } from './grain.js'
import { shaders } from './shading.js'
const resolution = 1024
function gl2(canvas, atlas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!gl) throw Error('此浏览器没有可用的 WebGL2')
  function program(pair) {
    const prog = gl.createProgram()
    pair.forEach((text, i) => {
      const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)
      gl.shaderSource(s, text)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
      gl.attachShader(prog, s)
    })
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog))
    gl.uniformBlockBinding(prog, gl.getUniformBlockIndex(prog, 'U'), 0)
    return prog
  }
  const source = shaders(false),
    main = program(source.scene),
    depth = program(source.depth)
  const u = gl.createBuffer()
  gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, u)
  const tex = gl.createTexture(),
    fbo = gl.createFramebuffer()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, resolution, resolution)
  for (const [p, v] of [
    [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
  ])
    gl.texParameteri(gl.TEXTURE_2D, p, v)
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0)
  gl.drawBuffers([gl.NONE])
  gl.readBuffer(gl.NONE)
  if (typeof LAND_LIGHTS !== 'undefined' && LAND_LIGHTS) {
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    grain().forEach((m, i) =>
      gl.texImage2D(gl.TEXTURE_2D, i, gl.RGBA8, 256 >> i, 256 >> i, 0, gl.RGBA, gl.UNSIGNED_BYTE, m),
    )
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.useProgram(main)
    gl.uniform1i(gl.getUniformLocation(main, 'grainMap'), 1)
    if (atlas)
      for (const [slot, levels] of atlas.entries()) {
        gl.activeTexture(gl.TEXTURE2 + slot)
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
        levels.forEach((data, i) =>
          gl.texImage2D(gl.TEXTURE_2D, i, gl.RGBA8, 512 >> i, 512 >> i, 0, gl.RGBA, gl.UNSIGNED_BYTE, data),
        )
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
        gl.uniform1i(gl.getUniformLocation(main, ['fieldMap', 'rockMap', 'gardenMap'][slot]), 2 + slot)
      }
    if (atlas) {
      gl.useProgram(depth)
      gl.uniform1i(gl.getUniformLocation(depth, 'branchMap'), 4)
    }
    gl.activeTexture(gl.TEXTURE0)
  }
  gl.enable(gl.DEPTH_TEST)
  return {
    name: 'WebGL2',
    upload(rec, data, index, spans, stream) {
      if (spans && rec.buf) {
        gl.bindBuffer(gl.ARRAY_BUFFER, rec.buf)
        for (const [a, b] of spans) gl.bufferSubData(gl.ARRAY_BUFFER, a * 4, data.subarray(a, b))
        return
      }
      rec.buf ??= gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, rec.buf)
      gl.bufferData(gl.ARRAY_BUFFER, data, stream ? gl.STREAM_DRAW : gl.STATIC_DRAW)
      // Bake the interleaved layout once per mesh. All four attributes
      // and the element buffer used to be set again for every span/pass.
      if (!rec.vao) {
        rec.vao = gl.createVertexArray()
        gl.bindVertexArray(rec.vao)
        for (let i = 0; i < 4; i++) {
          gl.enableVertexAttribArray(i)
          gl.vertexAttribPointer(i, i === 3 ? 1 : 3, gl.FLOAT, false, 40, i * 12)
        }
      } else gl.bindVertexArray(rec.vao)
      if (index) {
        rec.ix ??= gl.createBuffer()
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rec.ix)
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW)
      }
      gl.bindVertexArray(null)
    },
    drop(r) {
      if (r.vao) gl.deleteVertexArray(r.vao)
      gl.deleteBuffer(r.buf)
      if (r.ix) gl.deleteBuffer(r.ix)
    },
    draw(info, objects, cast) {
      gl.bindBuffer(gl.UNIFORM_BUFFER, u)
      gl.bufferData(gl.UNIFORM_BUFFER, info, gl.DYNAMIC_DRAW)
      function pass(shadow, list) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, shadow ? fbo : null)
        gl.useProgram(shadow ? depth : main)
        gl.viewport(0, 0, shadow ? resolution : canvas.width, shadow ? resolution : canvas.height)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        let bound
        for (const rec of list) {
          if (bound !== rec.vao) gl.bindVertexArray((bound = rec.vao))
          if (rec.indexed) {
            gl.drawElements(gl.TRIANGLES, rec.count, gl.UNSIGNED_SHORT, 2 * (rec.first ?? 0))
          } else gl.drawArrays(gl.TRIANGLES, rec.first ?? 0, rec.count)
        }
      }
      if (cast.length) pass(true, cast)
      pass(false, objects)
      gl.bindVertexArray(null)
    },
  }
}
async function webgpu(canvas, onError, atlas) {
  const adapter = await navigator.gpu?.requestAdapter()
  if (!adapter) throw Error('当前环境未提供 WebGPU')
  const device = await adapter.requestDevice()
  device.lost.then((info) => onError(info.message || '图形设备断开'))
  device.pushErrorScope('validation')
  const format = navigator.gpu.getPreferredCanvasFormat()
  const src = shaders(true)
  function pipeline(shadow) {
    const module = device.createShaderModule({ code: shadow ? src.depth : src.scene })
    return device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: {
        module,
        entryPoint: 'vs',
        buffers: [
          {
            arrayStride: 40,
            attributes: [0, 1, 2, 3].map((i) => ({
              shaderLocation: i,
              format: i === 3 ? 'float32' : 'float32x3',
              offset: 12 * i,
            })),
          },
        ],
      },
      ...(shadow && !atlas
        ? {}
        : { fragment: { module, entryPoint: 'fs', targets: shadow ? [] : [{ format }] } }),
      multisample: { count: shadow ? 1 : 4 },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
    })
  }
  const [depth, scene] = await Promise.all([pipeline(true), pipeline(false)])
  const u = device.createBuffer({
    size: typeof LAND_LIGHTS !== 'undefined' && LAND_LIGHTS ? 7472 : 176,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  })
  const map = device
    .createTexture({
      size: [resolution, resolution],
      format: 'depth24plus',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
    .createView()
  const cmp = device.createSampler({ compare: 'less-equal', minFilter: 'linear', magFilter: 'linear' })
  const group = (p, extra = []) =>
    device.createBindGroup({
      layout: p.getBindGroupLayout(0),
      entries: [{ buffer: u }, ...extra].map((resource, binding) => ({ binding, resource })),
    })
  const bindings = [map, cmp]
  if (typeof LAND_LIGHTS !== 'undefined' && LAND_LIGHTS) {
    const field = device.createTexture({
      size: [256, 256],
      mipLevelCount: 9,
      format: 'rgba8unorm',
      usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING,
    })
    grain().forEach((m, i) =>
      device.queue.writeTexture({ texture: field, mipLevel: i }, m, { bytesPerRow: 4 * (256 >> i) }, [
        256 >> i,
        256 >> i,
      ]),
    )
    bindings.push(
      field.createView(),
      device.createSampler({
        addressModeU: 'repeat',
        addressModeV: 'repeat',
        minFilter: 'linear',
        magFilter: 'linear',
        mipmapFilter: 'linear',
      }),
    )
  }
  if (atlas)
    for (const levels of atlas) {
      const field = device.createTexture({
        size: [512, 512],
        mipLevelCount: 10,
        format: 'rgba8unorm',
        usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING,
      })
      levels.forEach((data, i) =>
        device.queue.writeTexture({ texture: field, mipLevel: i }, data, { bytesPerRow: 4 * (512 >> i) }, [
          512 >> i,
          512 >> i,
        ]),
      )
      bindings.push(field.createView())
    }
  const ds = group(depth, atlas ? [bindings[6], bindings[3]] : []),
    ss = group(scene, bindings)
  const err = await device.popErrorScope()
  if (err) throw err
  const context = canvas.getContext('webgpu')
  context.configure({ device, format, alphaMode: 'premultiplied' })
  device.addEventListener('uncapturederror', (e) => onError(e.error.message))
  let color,
    z,
    colorView,
    depthView,
    pending = 0
  return {
    name: 'WebGPU',
    busy: () => pending >= 2,
    upload(rec, data, index, spans) {
      if (spans && rec.buf) {
        for (const [a, b] of spans) device.queue.writeBuffer(rec.buf, a * 4, data.subarray(a, b))
        return
      }
      if (!rec.buf || rec.buf.size < data.byteLength) {
        rec.buf?.destroy()
        rec.buf = device.createBuffer({
          size: Math.max(4, data.byteLength),
          usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
        })
      }
      device.queue.writeBuffer(rec.buf, 0, data)
      if (index) {
        if (!rec.ix || rec.ix.size < index.byteLength) {
          rec.ix?.destroy()
          rec.ix = device.createBuffer({
            size: Math.max(4, index.byteLength),
            usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
          })
        }
        device.queue.writeBuffer(rec.ix, 0, index)
      }
    },
    drop(r) {
      r.buf.destroy()
      r.ix?.destroy()
    },
    draw(info, objects, cast) {
      device.queue.writeBuffer(u, 0, info)
      if (!color || color.width !== canvas.width || color.height !== canvas.height) {
        color?.destroy()
        z?.destroy()
        const target = (format) =>
          device.createTexture({
            size: [canvas.width, canvas.height],
            sampleCount: 4,
            format,
            usage: GPUTextureUsage.RENDER_ATTACHMENT,
          })
        color = target(format)
        z = target('depth24plus')
        colorView = color.createView()
        depthView = z.createView()
      }
      const enc = device.createCommandEncoder()
      function pass(shadow, list) {
        const r = enc.beginRenderPass({
          colorAttachments: shadow
            ? []
            : [
                {
                  view: colorView,
                  resolveTarget: context.getCurrentTexture().createView(),
                  loadOp: 'clear',
                  storeOp: 'discard',
                  clearValue: [0, 0, 0, 0],
                },
              ],
          depthStencilAttachment: {
            view: shadow ? map : depthView,
            depthClearValue: 1,
            depthLoadOp: 'clear',
            depthStoreOp: shadow ? 'store' : 'discard',
          },
        })
        r.setPipeline(shadow ? depth : scene)
        r.setBindGroup(0, shadow ? ds : ss)
        let bound, index
        for (const v of list) {
          if (bound !== v.buf) r.setVertexBuffer(0, (bound = v.buf))
          if (v.indexed) {
            if (index !== v.ix) r.setIndexBuffer((index = v.ix), 'uint16')
            r.drawIndexed(v.count, 1, v.first ?? 0)
          } else r.draw(v.count, 1, v.first ?? 0)
        }
        r.end()
      }
      if (cast.length) pass(true, cast)
      pass(false, objects)
      device.queue.submit([enc.finish()])
      // The valley loop can skip visual samples if the GPU is two frames
      // behind. Simulation never waits for a readback or a queue drain.
      if (atlas && device.queue.onSubmittedWorkDone) {
        pending++
        const complete = () => {
          pending--
        }
        device.queue.onSubmittedWorkDone().then(complete, complete)
      }
    },
  }
}
export async function device(canvas, prefer, fail, atlas) {
  let api,
    why = ''
  if (prefer !== 'webgl2')
    try {
      api = await webgpu(canvas, fail, atlas)
    } catch (e) {
      why = e.message
      console.warn(why)
    }
  if (!api) api = gl2(canvas, atlas)
  const assets = new Map()
  return {
    name: api.name,
    busy: api.busy,
    why,
    set(key, mesh) {
      const v = assets.get(key) || {},
        points = mesh.vertices ?? mesh.v,
        data = points instanceof Float32Array ? points : new Float32Array(points)
      const patch = mesh.spans && v.capacity === data.length && !mesh.index && !v.indexed
      api.upload(v, data, mesh.index, patch ? mesh.spans : null, mesh.stream)
      v.capacity = data.length
      v.indexed = !!mesh.index
      v.count = mesh.count ?? data.length / 10
      assets.set(key, v)
    },
    drop(key) {
      if (assets.has(key)) {
        api.drop(assets.get(key))
        assets.delete(key)
      }
    },
    draw(info, keys, casters) {
      const list = (k) =>
        k
          .map((x) => {
            if (typeof x === 'string') return assets.get(x)
            const v = assets.get(x.key)
            if (!v || x.first < 0 || x.first + x.count > v.count) throw Error('Invalid vertex span ' + x.key)
            return { ...v, first: x.first, count: x.count }
          })
          .filter((v) => v?.count)
      const main = list(keys),
        shadow = list(casters)
      api.draw(info, main, shadow)
      return {
        calls: main.length + shadow.length,
        triangles: [...main, ...shadow].reduce((s, v) => s + v.count / 3, 0),
      }
    },
  }
}
