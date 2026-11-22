/** ChatBox 的独立聊天图标；与 Android 自适应图标使用相同路径。 */
export const AppMark = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 108 108" fill="none" aria-hidden="true">
    <rect width="108" height="108" rx="28" fill="#426EFE" />
    <path
      d="M39 30H69C76.18 30 82 35.82 82 43V59C82 66.18 76.18 72 69 72H47L27 83V43C27 35.82 32.82 30 40 30Z"
      fill="white"
    />
    <path d="M40 46H68V51H40V46ZM40 57H59V62H40V57Z" fill="#426EFE" />
  </svg>
)
