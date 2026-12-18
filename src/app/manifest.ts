import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
	return {
		name: "Mail by Shah Dhairya",
		short_name: "Mail",
		description: "Mail by Shah Dhairya — your independent email workspace.",
		id: "/",
		scope: "/",
		// Launch at the public same-origin entry point; signed-in users are routed to Inbox.
		start_url: "/",
		display: "standalone",
		prefer_related_applications: false,
		shortcuts: [
			{name:"Compose",url:"/compose",icons:[{src:"/icon-192.png",sizes:"192x192"}]},
			{name:"Drive",url:"/drive",icons:[{src:"/icon-192.png",sizes:"192x192"}]},
			{name:"Calendar",url:"/calendar",icons:[{src:"/icon-192.png",sizes:"192x192"}]},
		],
		background_color: "#ffffff",
		theme_color: "#f6f8fc",
		icons: [
			{ src: "/icon-192.png", sizes: "192x192", type: "image/png" },
			{ src: "/icon-512.png", sizes: "512x512", type: "image/png" },
			{ src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
		],
	};
}
