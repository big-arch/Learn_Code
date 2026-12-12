import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import './atlas-sphere.css'

interface AtlasProps {
  items: { title: string; image: string }[]
  paused: boolean
  shuffle: number
  zoom: number
  onSelect: (index: number) => void
  onHover?: (index: number | null) => void
}

const TAU = Math.PI * 2
const distance = 5.6
const cellWidth = 256, cellHeight = 144
const clamp = THREE.MathUtils.clamp

// Fewer cards at higher latitudes keep each illustration close to its original aspect.
function makeSlots() {
  const slots = []
  for (let row = -9; row <= 9; row++) {
    const latitude = row * Math.PI / 20
    const count = Math.round(24 * Math.cos(latitude))
    for (let i = 0; i < count; i++) {
      const longitude = (i + Math.sin(row * 2.32) * .36) * TAU / count
      const center = new THREE.Vector3().setFromSphericalCoords(1, Math.PI / 2 - latitude, longitude)
      const width = Math.min(.23, TAU * Math.cos(Math.abs(latitude) + .048) / count * .94)
      slots.push({ latitude, longitude, center, width, index: 0, focus: 0 })
    }
  }
  return slots
}

// Keep repeated illustrations far apart, including at the seam behind the globe.
function distribute(slots: ReturnType<typeof makeSlots>, count: number, seed: number) {
  let state = (seed + 153) >>> 0
  const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296)
  const positions: THREE.Vector3[][] = Array.from({ length: count }, () => [])
  for (const slot of slots) {
    let best = Infinity
    positions.forEach((placed, index) => {
      let nearest = -1
      for (const center of placed) nearest = Math.max(nearest, slot.center.dot(center))
      const score = nearest + placed.length * .12 + random() * .12
      if (score < best) { best = score; slot.index = index }
    })
    positions[slot.index].push(slot.center)
  }
}

// A single texture atlas and draw call for all the cards. Inset sampling stops
// neighbouring cells bleeding into each other at grazing angles.
function makeMaterial(texture: THREE.CanvasTexture, columns: number, rows: number) {
  return new THREE.ShaderMaterial({
    uniforms: { art: { value: texture }, grid: { value: new THREE.Vector2(columns, rows) } },
    vertexShader: `
      attribute vec2 tile;
      varying vec2 local;
      varying vec2 samplePoint;
      varying float focus;
      varying float light;
      uniform vec2 grid;
      void main() {
        vec4 worldCenter = modelViewMatrix * instanceMatrix[3];
        vec3 facing = normalize(mat3(modelViewMatrix) * instanceMatrix[2].xyz);
        local = uv;
        focus = tile.y;
        vec2 cell = vec2(mod(tile.x, grid.x), grid.y - 1. - floor(tile.x / grid.x));
        samplePoint = (cell + .016 + .968 * uv) / grid;
        light = smoothstep(0., .82, dot(facing, normalize(-worldCenter.xyz)));
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D art;
      varying vec2 local;
      varying vec2 samplePoint;
      varying float focus;
      varying float light;
      void main() {
        vec2 aspect = vec2(1.77778, 1.);
        vec2 q = abs(local - .5) * aspect - (.5 * aspect - .105);
        float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .105;
        float edge = max(.002, fwidth(d));
        if (d > edge) discard;
        vec3 color = texture2D(art, samplePoint).rgb;
        float rim = smoothstep(-.028 - edge, -.028 + edge, d);
        color = mix(color * (1. + .2 * focus), vec3(1., .77, .34), rim * focus);
        float alpha = mix(.23 + .77 * light, 1., focus);
        gl_FragColor = vec4(color, alpha * (1. - smoothstep(-edge, edge, d)));
        #include <colorspace_fragment>
      }`,
    transparent: true,
  })
}

export function AtlasSphere(props: AtlasProps) {
  const host = useRef<HTMLDivElement>(null)
  const latest = useRef(props)
  const wake = useRef<(() => void) | undefined>(undefined)
  const [selected, setSelected] = useState<number | null>(null)
  const id = useId()
  const sources = JSON.stringify(props.items)
  useLayoutEffect(() => { latest.current = props })
  useLayoutEffect(() => { wake.current?.() }, [props.paused, props.shuffle, props.zoom])

  useEffect(() => {
    const root = host.current
    const items: AtlasProps['items'] = JSON.parse(sources)
    if (!root || !items.length) return
    let disposed = false, visible = true, frame = 0, last = performance.now()
    let shuffle = latest.current.shuffle, phase = 1, yaw = .09, pitch = -.115
    let zoom = latest.current.zoom, spin = 0, focused = -1, keyboard = false
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const still = () => media.matches || latest.current.paused
    const slots = makeSlots()
    distribute(slots, items.length, shuffle)
    const columns = Math.ceil(Math.sqrt(items.length * cellHeight / cellWidth))
    const rows = Math.ceil(items.length / columns)
    const sheet = document.createElement('canvas')
    sheet.width = columns * cellWidth
    sheet.height = rows * cellHeight
    const paint = sheet.getContext('2d')!
    const texture = new THREE.CanvasTexture(sheet)
    texture.colorSpace = THREE.SRGBColorSpace
    const geometry = new THREE.PlaneGeometry()
    const tile = new THREE.InstancedBufferAttribute(new Float32Array(slots.length * 2), 2)
    geometry.setAttribute('tile', tile)
    const material = makeMaterial(texture, columns, rows)
    const cards = new THREE.InstancedMesh(geometry, material, slots.length)
    cards.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.25)
    const scene = new THREE.Scene()
    scene.add(cards)
    const camera = new THREE.PerspectiveCamera(23, 1, .1, 12)
    camera.position.z = distance
    camera.updateMatrixWorld()
    const transform = new THREE.Object3D(), ray = new THREE.Raycaster(), pointer = new THREE.Vector2()
    const instances = slots.map(() => new THREE.Matrix4())
    const mediaCanvas = document.createElement('canvas')
    let renderer: THREE.WebGLRenderer | null = null
    let flat: CanvasRenderingContext2D | null = null
    let w = 0, h = 0

    // The 2D path uses the same projected planes and raycaster, so losing a
    // WebGL context never takes away dragging, picking, or keyboard access.
    function switchToCanvas() {
      renderer?.dispose()
      renderer = null
      const fallback = document.createElement('canvas')
      fallback.setAttribute('aria-hidden', 'true')
      flat = fallback.getContext('2d')
      if (mediaCanvas.isConnected) mediaCanvas.replaceWith(fallback)
      else root!.appendChild(fallback)
    }
    try {
      if (!mediaCanvas.getContext('webgl2', { alpha: true, antialias: true })) throw Error()
      renderer = new THREE.WebGLRenderer({ canvas: mediaCanvas, alpha: true, antialias: true })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
      mediaCanvas.setAttribute('aria-hidden', 'true')
      root.appendChild(mediaCanvas)
    } catch { switchToCanvas() }

    const projection = new THREE.Matrix4(), v = new THREE.Vector3()
    function drawFallback(ctx: CanvasRenderingContext2D) {
      ctx.clearRect(0, 0, w, h)
      const scale = h * camera.projectionMatrix.elements[5] / 2
      slots.forEach((slot, i) => {
        projection.multiplyMatrices(cards.matrixWorld, instances[i])
        const p = projection.elements
        const facing = (p[14] - 1 / distance) / (1 - 1 / distance)
        if (facing <= 0) return
        const f = scale / (distance - p[14]), cx = w / 2 + f * p[12], cy = h / 2 - f * p[13]
        const dx = p[12] / (distance - p[14]), dy = p[13] / (distance - p[14])
        ctx.save()
        ctx.translate(cx, cy)
        ctx.transform(f * (p[0] + dx * p[2]) / cellWidth, -f * (p[1] + dy * p[2]) / cellWidth,
          -f * (p[4] + dx * p[6]) / cellHeight, f * (p[5] + dy * p[6]) / cellHeight, 0, 0)
        ctx.globalAlpha = clamp(.22 + facing + slot.focus, 0, 1)
        ctx.beginPath()
        ctx.roundRect(-cellWidth / 2, -cellHeight / 2, cellWidth, cellHeight, 15)
        ctx.clip()
        ctx.drawImage(sheet, (slot.index % columns) * cellWidth, Math.floor(slot.index / columns) * cellHeight,
          cellWidth, cellHeight, -cellWidth / 2, -cellHeight / 2, cellWidth, cellHeight)
        if (slot.focus > .1) { ctx.lineWidth = 10 * slot.focus; ctx.strokeStyle = '#ffdf98'; ctx.stroke() }
        ctx.restore()
      })
    }

    let drag: { id: number; x: number; y: number; yaw: number; pitch: number; time: number; moved: boolean } | null = null
    const request = () => {
      if (!disposed && !frame && visible && !document.hidden) frame = requestAnimationFrame(draw)
    }
    function highlight(index: number) {
      if (index === focused) return
      focused = index
      const current = slots[index]?.index ?? null
      setSelected(current)
      latest.current.onHover?.(current)
      root!.style.cursor = index >= 0 ? 'pointer' : 'grab'
      request()
    }
    let dirty = true
    function draw(now: number) {
      frame = 0
      if (!w || !h || disposed || !visible || document.hidden) return
      const dt = clamp((now - last) / 1000, 0, .05)
      last = now
      const { shuffle: target, zoom: goal } = latest.current
      const reduced = still()
      const smooth = reduced ? 1 : 1 - Math.exp(-dt * 14)
      if (target !== shuffle) {
        shuffle = target
        highlight(-1)
        phase = 0
      }
      if (phase < 1) {
        const prev = phase
        phase = reduced ? 1 : Math.min(1, phase + dt / .66)
        if (prev < .5 && phase >= .5) {
          highlight(-1)
          distribute(slots, items.length, shuffle)
        }
        if (!reduced) yaw += (phase - prev) * .9 * Math.sin(phase * Math.PI)
        dirty = true
      }
      const idle = !drag && focused < 0 && !reduced
      if (idle) {
        yaw += (.055 + spin) * dt
        spin *= Math.exp(-dt * 4.5)
      }
      zoom += (goal - zoom) * smooth
      if (Math.abs(zoom - goal) < .001) zoom = goal
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(1, h / w) * .187 / clamp(zoom, .55, 2.5)))
      camera.updateProjectionMatrix()
      cards.rotation.set(pitch, yaw, -.055, 'ZXY')
      let moving = false
      const collapse = Math.sin(phase * Math.PI) ** 3
      let updateBuffers = false
      slots.forEach((slot, i) => {
        const targetFocus = focused === i ? 1 : 0
        if (slot.focus === targetFocus && !dirty) return
        slot.focus += (targetFocus - slot.focus) * smooth
        if (Math.abs(targetFocus - slot.focus) < .005) slot.focus = targetFocus
        else moving = true
        const size = slot.width * (1 + .12 * slot.focus) * (1 - .93 * collapse)
        transform.position.copy(slot.center).multiplyScalar(1 + .028 * slot.focus)
        transform.rotation.set(-slot.latitude, slot.longitude, 0, 'YXZ')
        transform.scale.set(size, size * cellHeight / cellWidth, 1)
        transform.updateMatrix()
        instances[i].copy(transform.matrix)
        cards.setMatrixAt(i, transform.matrix)
        tile.setXY(i, slot.index, slot.focus)
        updateBuffers = true
      })
      if (updateBuffers) {
        tile.needsUpdate = true
        cards.instanceMatrix.needsUpdate = true
      }
      dirty = false
      cards.updateMatrixWorld()
      if (renderer) renderer.render(scene, camera)
      else if (flat) drawFallback(flat)
      if (idle || moving || phase < 1 || zoom !== goal) request()
    }
    const resize = () => {
      w = root.clientWidth
      h = root.clientHeight
      if (!w || !h) return
      camera.aspect = w / h
      renderer?.setSize(w, h, false)
      if (flat) {
        const ratio = Math.min(devicePixelRatio || 1, 1.5)
        flat.canvas.width = Math.round(w * ratio)
        flat.canvas.height = Math.round(h * ratio)
        flat.setTransform(ratio, 0, 0, ratio, 0, 0)
      }
      request()
    }

    const images = items.map((item, i) => {
      const x = i % columns * cellWidth, y = Math.floor(i / columns) * cellHeight
      const color = paint.createLinearGradient(x, y, x + cellWidth, y + cellHeight)
      color.addColorStop(0, `hsl(${i * 139} 33% 29%)`)
      color.addColorStop(1, '#181c28')
      paint.fillStyle = color
      paint.fillRect(x, y, cellWidth, cellHeight)
      paint.fillStyle = '#ffedc1'
      paint.font = 'bold 28px sans-serif'
      paint.textAlign = 'center'
      paint.fillText(item.title, x + cellWidth / 2, y + cellHeight * .56, cellWidth - 24)
      const image = new Image()
      image.crossOrigin = 'anonymous'
      image.decoding = 'async'
      image.onload = () => {
        if (disposed) return
        const r = Math.min(image.naturalWidth / cellWidth, image.naturalHeight / cellHeight)
        paint.drawImage(image, (image.naturalWidth - cellWidth * r) / 2, (image.naturalHeight - cellHeight * r) / 2,
          cellWidth * r, cellHeight * r, x, y, cellWidth, cellHeight)
        texture.needsUpdate = true
        request()
      }
      if (item.image) image.src = item.image
      return image
    })

    function pick(event: PointerEvent) {
      const bounds = root!.getBoundingClientRect()
      pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2)
      ray.setFromCamera(pointer, camera)
      return ray.intersectObject(cards, false)[0]?.instanceId ?? -1
    }
    const down = (event: PointerEvent) => {
      if (!event.isPrimary || event.button || drag) return
      keyboard = false
      spin = 0
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw, pitch, time: event.timeStamp, moved: false }
      root.setPointerCapture(event.pointerId)
      root.style.cursor = 'grabbing'
    }
    const move = (event: PointerEvent) => {
      if (!event.isPrimary) return
      if (!drag) {
        if (event.pointerType === 'mouse') { keyboard = false; highlight(pick(event)) }
        return
      }
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y
      if (!drag.moved && Math.hypot(dx, dy) < 5) return
      drag.moved = true
      highlight(-1)
      root.style.cursor = 'grabbing'
      const previous = yaw
      const sensitivity = 2.5 / (Math.min(w, h) * zoom)
      yaw = drag.yaw + dx * sensitivity
      pitch = clamp(drag.pitch + dy * sensitivity, -1.5, 1.5)
      spin = clamp((yaw - previous) * 1000 / Math.max(8, event.timeStamp - drag.time), -2, 2)
      drag.time = event.timeStamp
      request()
    }
    const release = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return
      const clicked = !drag.moved && event.type === 'pointerup'
      if (event.timeStamp - drag.time > 100 || still()) spin = 0
      drag = null
      if (root.hasPointerCapture(event.pointerId)) root.releasePointerCapture(event.pointerId)
      const hit = clicked ? pick(event) : -1
      highlight(event.pointerType === 'mouse' ? hit : -1)
      root.style.cursor = focused >= 0 ? 'pointer' : 'grab'
      request()
      if (hit >= 0) latest.current.onSelect(slots[hit].index)
    }
    const leave = () => { if (!drag && !keyboard) highlight(-1) }
    const focus = () => {
      if (!root.matches(':focus-visible')) return
      keyboard = true
      let best = -Infinity, index = 0
      slots.forEach((s, i) => {
        const z = v.copy(s.center).applyMatrix4(cards.matrixWorld).z
        if (z > best) { best = z; index = i }
      })
      highlight(index)
    }
    const blur = () => { keyboard = false; highlight(-1) }
    const keys = (event: KeyboardEvent) => {
      if (event.altKey || event.metaKey || event.ctrlKey) return
      const current = slots[focused]?.index ?? 0
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        latest.current.onSelect(current)
        return
      }
      const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown'
      if (!forward && event.key !== 'ArrowLeft' && event.key !== 'ArrowUp') return
      event.preventDefault()
      keyboard = true
      const wanted = (current + (forward ? 1 : -1) + items.length) % items.length
      let index = -1, best = -Infinity
      slots.forEach((s, i) => {
        if (s.index !== wanted) return
        const z = v.copy(s.center).applyMatrix4(cards.matrixWorld).z
        if (z > best) { best = z; index = i }
      })
      if (index < 0) return
      yaw = -slots[index].longitude
      pitch = slots[index].latitude
      spin = 0
      highlight(index)
      request()
    }
    const lost = (event: Event) => { event.preventDefault(); switchToCanvas(); resize() }
    const observer = new ResizeObserver(resize)
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; request() })
    intersection.observe(root)
    observer.observe(root)
    mediaCanvas.addEventListener('webglcontextlost', lost)
    media.addEventListener('change', request)
    document.addEventListener('visibilitychange', request)
    root.addEventListener('pointerdown', down)
    root.addEventListener('pointermove', move)
    root.addEventListener('pointerup', release)
    root.addEventListener('pointercancel', release)
    root.addEventListener('lostpointercapture', release)
    root.addEventListener('pointerleave', leave)
    root.addEventListener('keydown', keys)
    root.addEventListener('focus', focus)
    root.addEventListener('blur', blur)
    wake.current = request
    resize()
    return () => {
      disposed = true
      wake.current = undefined
      cancelAnimationFrame(frame)
      observer.disconnect()
      intersection.disconnect()
      mediaCanvas.removeEventListener('webglcontextlost', lost)
      media.removeEventListener('change', request)
      document.removeEventListener('visibilitychange', request)
      root.removeEventListener('pointerdown', down)
      root.removeEventListener('pointermove', move)
      root.removeEventListener('pointerup', release)
      root.removeEventListener('pointercancel', release)
      root.removeEventListener('lostpointercapture', release)
      root.removeEventListener('pointerleave', leave)
      root.removeEventListener('keydown', keys)
      root.removeEventListener('focus', focus)
      root.removeEventListener('blur', blur)
      for (const image of images) image.onload = null
      cards.dispose()
      geometry.dispose()
      texture.dispose()
      material.dispose()
      renderer?.dispose()
      root.querySelector('canvas')?.remove()
    }
  }, [sources])

  return <div ref={host} className="atlas-sphere" role="listbox" tabIndex={0}
    aria-label="Сфера уроков. Выбери занятие стрелками и открой клавишей Enter."
    aria-activedescendant={selected === null ? undefined : id + '-' + selected}>
    <div className="atlas-sphere-options">
      {props.items.map((item, index) => <span key={index} id={id + '-' + index} role="option" aria-selected={selected === index}>{item.title}</span>)}
    </div>
  </div>
}
