import { useEffect, useEffectEvent, useState, type RefObject } from "react";
import type { StudioFrontOptions, StudioFrontScene } from "./studio-front-scene";

/**
 * Loads the 3D studio into `host` once it is close to the screen, and pauses it whenever it is off screen.
 * `panel` is the conversation: when it lies over the scene, the room stays centred in the space beside it.
 */
export function useStudioScene(
  host: RefObject<HTMLElement | null>,
  panel: RefObject<HTMLElement | null>,
  options: Pick<StudioFrontOptions, "journey" | "onDoor"> & { onReady: (scene: StudioFrontScene | null) => void },
) {
  const [failed, setFailed] = useState(false);
  const ready = useEffectEvent(options.onReady);
  const enter = useEffectEvent(() => options.onDoor?.());
  const { journey } = options;

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let scene: StudioFrontScene | undefined;
    let loading = false;
    let onScreen = false;
    let gone = false;
    let losses = 0;

    const covered = () => {
      const width = panel.current?.offsetWidth ?? 0;
      return width < window.innerWidth * 0.7 ? width : 0;
    };
    const build = () => import("./studio-front-scene")
      .then(({ createStudioFront }) => {
        if (gone) return;
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        scene = createStudioFront(element, { journey, reducedMotion, covered, onDoor: () => enter(), onLost });
        ready(scene);
        scene.setActive(onScreen);
      })
      .catch(() => { if (!gone) setFailed(true); });
    /* Phones may take the graphics away while another app is open: build the studio again on return, up to three times. */
    const rebuild = () => {
      if (gone) return;
      if (document.hidden) document.addEventListener("visibilitychange", rebuild, { once: true });
      else build();
    };
    const onLost = () => {
      scene?.dispose();
      scene = undefined;
      ready(null);
      if (++losses > 3) setFailed(true);
      else setTimeout(rebuild, 300);
    };
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || loading) return;
      loading = true;
      build();
    }, { rootMargin: "400px" });
    const visible = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      scene?.setActive(onScreen);
    });
    near.observe(element);
    visible.observe(element);

    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", rebuild);
      near.disconnect();
      visible.disconnect();
      scene?.dispose();
      ready(null);
    };
  }, [host, panel, journey]);

  return failed;
}
