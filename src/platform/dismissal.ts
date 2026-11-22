const layers: { dismiss: () => void }[] = []

/** 菜单、下拉框和弹窗共享叠放顺序，返回键/Escape 一次只关闭最上层。 */
export const registerDismissLayer = (dismiss: () => void) => {
  const layer = { dismiss }
  layers.push(layer)
  return {
    isTop: () => layers.at(-1) === layer,
    remove: () => {
      const index = layers.indexOf(layer)
      if (index >= 0) {
        layers.splice(index, 1)
      }
    },
  }
}

export const hasOpenDismissLayer = () => layers.length > 0

export const dismissTopLayer = (): boolean => {
  const layer = layers.at(-1)
  if (!layer) {
    return false
  }
  layer.dismiss()
  return true
}
