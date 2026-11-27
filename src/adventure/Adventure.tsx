import { OpenWorld } from './OpenWorld'

export function Adventure({ onLab }: { onLab: () => void }) {
  return <OpenWorld onLab={onLab} />
}
