// 与首版 Android 启动器共用高密度原图。
const launcherIcon = new URL(
  '../../../android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
  import.meta.url
).href

export const AppMark = ({ className }: { className?: string }) => (
  <img className={className} src={launcherIcon} alt="" draggable={false} />
)
