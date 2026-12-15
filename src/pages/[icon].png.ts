import type { APIRoute } from "astro";
import {
  dimensions,
  faviconSize,
  manifestSizes,
  png,
  touchIcon,
} from "@/lib/icons";

export function getStaticPaths() {
  return [
    { params: { icon: "apple-touch-icon" } },
    {
      params: { icon: `favicon-${dimensions(faviconSize)}` },
      props: { size: faviconSize },
    },
    ...manifestSizes.map((size) => ({
      params: { icon: `icon-${size}` },
      props: { size },
    })),
  ];
}

export const GET: APIRoute = async ({ props }) => {
  const image = props.size ? await png(props.size) : await touchIcon();
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/png" },
  });
};
