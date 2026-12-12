import * as THREE from 'three'
const TAU = Math.PI * 2
export const cellWidth = 256, cellHeight = 144

// Fewer cards at higher latitudes keep each illustration close to its original aspect.
export function makeSlots() {
  const slots = []
  for (let row = -9; row <= 9; row++) {
    const latitude = row * Math.PI / 20
    const count = Math.round(24 * Math.cos(latitude))
    for (let i = 0; i < count; i++) {
      const longitude = (i + Math.sin(row * 2.32) * .36) * TAU / count
      const center = new THREE.Vector3().setFromSphericalCoords(1, Math.PI / 2 - latitude, longitude)
      // The upper edge is closer to the pole. Keep both corners inside the
      // longitude sector even when neighbouring cards are being highlighted.
      const slope=Math.tan(Math.PI/count)
      const tangentWidth=2*Math.cos(latitude)*slope/(1+cellHeight/cellWidth*Math.abs(Math.sin(latitude))*slope)
      const width = Math.min(.23, tangentWidth*.895)
      slots.push({ latitude, longitude, center, width, index: 0, focus: 0 })
    }
  }
  return slots
}


export function placeCard(transform:THREE.Object3D,slot:ReturnType<typeof makeSlots>[number],collapse:number){
  const size=slot.width*(1+.12*slot.focus)*(1-.93*collapse)
  transform.position.copy(slot.center).multiplyScalar(1+.028*slot.focus)
  transform.rotation.set(-slot.latitude,slot.longitude,0,'YXZ')
  transform.scale.set(size,size*cellHeight/cellWidth,1)
  transform.updateMatrix()
}
