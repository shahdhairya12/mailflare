"use client";

import { useState, type MouseEvent } from "react";
import { Download } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { canPreview } from "./drive-utils";
import { getMimeEssence } from "@/lib/http/content-type";

export function DrivePreviewBody({ src, downloadHref, onDownload, contentType, name }: { src: string; downloadHref: string; onDownload?: (event: MouseEvent) => void; contentType: string; name: string }) {
	const { t } = useLanguage();
	const [failedSrc, setFailedSrc] = useState<string | null>(null);
	if (!canPreview(contentType) || failedSrc === src) {
		return (
			<div className="flex h-full flex-col items-center justify-center gap-4 text-sm text-[#e8eaed]">
				<p>{failedSrc === src ? "Preview could not be loaded. Try downloading the file." : t("drive.noPreview")}</p>
				<a href={downloadHref} onClick={onDownload} className="inline-flex items-center gap-2 rounded-full bg-[#e8eaed] px-4 py-2 font-medium text-[#202124]"><Download size={16} />{t("drive.download")}</a>
			</div>
		);
	}
	const essence = getMimeEssence(contentType) ?? "";
	if (essence.startsWith("image/")) return <img src={src} onError={() => setFailedSrc(src)} alt={name} className="mx-auto max-h-full max-w-full object-contain" />;
	if (essence.startsWith("video/")) return <video src={src} onError={() => setFailedSrc(src)} controls className="mx-auto max-h-full max-w-full" />;
	if (essence.startsWith("audio/")) return <div className="flex h-full items-center justify-center"><audio src={src} onError={() => setFailedSrc(src)} controls /></div>;
	return <iframe src={src} title={name} className="h-full min-h-0 flex-1 w-full rounded-lg" style={{ background: "#fff", colorScheme: "light" }} />;
}
