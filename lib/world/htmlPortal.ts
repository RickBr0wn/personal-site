// Container for drei <Html> overlays (labels, speech bubbles).
//
// By default <Html> mounts into the canvas's wrapper. When the whole world
// unmounts ("Exit to title"), that wrapper is removed first and each overlay's
// cleanup then fails with "removeChild: not a child of this node". Rendering
// into a container that stays mounted for the whole page avoids that.
export const htmlPortal: { current: HTMLDivElement } = { current: null as unknown as HTMLDivElement }
