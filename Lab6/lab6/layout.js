function computeLayout(area) {
  const topHeight = Math.floor(area.height * 0.62);
  const half = Math.floor(area.width / 2);
  return {
    object2: { x: area.x, y: area.y, width: half, height: topHeight },
    object3: { x: area.x + half, y: area.y, width: area.width - half, height: topHeight },
    manager: { x: area.x, y: area.y + topHeight, width: area.width, height: area.height - topHeight }
  };
}

module.exports = { computeLayout };