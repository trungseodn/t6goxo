import * as path from 'path';
import * as fs from 'fs';

export function ztteam_getStorageRoot(): string {
  return process.env.STORAGE_PATH || path.join(process.cwd(), 'storage');
}

export function ztteam_getReelsPath(...subpaths: string[]): string {
  return path.join(ztteam_getStorageRoot(), 'reels', ...subpaths);
}

export function ztteam_getImagesPath(...subpaths: string[]): string {
  return path.join(ztteam_getStorageRoot(), 'images', ...subpaths);
}

export function ztteam_getTemplatesPath(...subpaths: string[]): string {
  return path.join(ztteam_getStorageRoot(), 'templates', ...subpaths);
}

export function ztteam_getYoutubePath(...subpaths: string[]): string {
  return path.join(ztteam_getStorageRoot(), 'youtube', ...subpaths);
}

export function ztteam_getVideosPath(...subpaths: string[]): string {
  return path.join(ztteam_getStorageRoot(), 'videos', ...subpaths);
}

export function ztteam_getSourceOriginalsPath(...subpaths: string[]): string {
  return path.join(ztteam_getStorageRoot(), 'images', 'source-originals', ...subpaths);
}

export function ztteam_getBgmPath(...subpaths: string[]): string {
  return path.join(ztteam_getStorageRoot(), 'bgm', ...subpaths);
}

export function ztteam_ensureStorageDirs(): void {
  const root = ztteam_getStorageRoot();
  const dirs = [
    root,
    path.join(root, 'reels'),
    path.join(root, 'images'),
    path.join(root, 'images', 'source-originals'),
    path.join(root, 'templates'),
    path.join(root, 'youtube'),
    path.join(root, 'videos'),
    path.join(root, 'bgm'),
  ];
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  /** Đồng bộ các file nhạc mẫu từ assets/bgm sang storage/bgm nếu chưa tồn tại */
  try {
    const assetsBgmDir = path.join(process.cwd(), 'assets', 'bgm');
    const storageBgmDir = path.join(root, 'bgm');
    if (fs.existsSync(assetsBgmDir)) {
      const files = fs.readdirSync(assetsBgmDir);
      for (const file of files) {
        const dest = path.join(storageBgmDir, file);
        if (!fs.existsSync(dest)) {
          fs.copyFileSync(path.join(assetsBgmDir, file), dest);
        }
      }
    }
  } catch (err) {
    /** Bỏ qua nếu không thể copy */
  }
}

/**
 * ZTTeam: Chuyển đổi URL bài viết từ website WordPress đích (st.melyweb.net hoặc story.banglaixegiare.com)
 * sang domain trực tiếp đăng lên Facebook (lifeofmystory.com) theo cơ chế Direct
 */
export function ztteam_rewriteUrlForFacebook(url?: string | null): string {
  if (!url) return '';
  return url
    .replace(/^https?:\/\/st\.melyweb\.net/gi, 'https://lifeofmystory.com')
    .replace(/^https?:\/\/story\.banglaixegiare\.com/gi, 'https://lifeofmystory.com');
}

/**
 * ZTTeam: Chuyển đổi mọi link trong nội dung văn bản (Caption, First comment, Reply Part 2)
 * sang domain lifeofmystory.com trước khi đăng lên Facebook
 */
export function ztteam_rewriteTextForFacebook(text?: string | null): string {
  if (!text) return '';
  return text
    .replace(/https?:\/\/st\.melyweb\.net/gi, 'https://lifeofmystory.com')
    .replace(/https?:\/\/story\.banglaixegiare\.com/gi, 'https://lifeofmystory.com');
}

/**
 * ZTTeam: Làm sạch triệt để rác Markdown ([](url), [Read Now](url), ### Heading, **)
 * và loại bỏ URL đối thủ/nguồn cào khỏi văn bản trước khi đăng lên Facebook.
 * Khi stripAllUrls = true (mặc định cho caption sạch), toàn bộ URL ngoài sẽ bị gỡ bỏ.
 */
export function ztteam_sanitizeFacebookText(
  text?: string | null,
  options?: { stripAllUrls?: boolean }
): string {
  if (!text) return '';
  const stripAllUrls = options?.stripAllUrls === true;
  const ownDomainPattern = /(?:lifeofmystory\.com|st\.imsb\.info|st\.melyweb\.net|story\.banglaixegiare\.com)/i;

  let cleaned = ztteam_rewriteTextForFacebook(text)
    /** Gỡ markdown image ![alt](url) */
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    /** Gỡ markdown link rỗng [](url) */
    .replace(/\[\s*\]\([^)]*\)/g, '')
    /** Gỡ markdown link [label](url): nếu label là CTA đọc tiếp hoặc link ngoài thì xóa sạch, ngược lại giữ chữ label */
    .replace(/\[([^\]]+)\]\(([^)]*)\)/g, (_match, label: string, url: string) => {
      const trimmedLabel = String(label || '').trim();
      const isGenericCta = /^(?:read\s*now|read\s*more|continue\s*reading|next\s*chapter|click\s*here|full\s*story|see\s*more|watch\s*now)$/i.test(trimmedLabel);
      if (isGenericCta || /^https?:\/\//i.test(trimmedLabel)) return '';
      if (!stripAllUrls && ownDomainPattern.test(url)) {
        return trimmedLabel ? `${trimmedLabel} ${url}` : url;
      }
      return trimmedLabel;
    })
    /** Gỡ dấu mở/đóng markdown link bị cắt nửa chừng (do cắt chuỗi 900 ký tự) */
    .replace(/\[[^\]]*\]\((?:https?:\/\/|www\.)[^\s)\n]*/gi, '')
    .replace(/(?:^|\s)[a-z0-9.-]+\.(?:feji\.io|idolsgift\.com|cafex\.biz|cfx\.bz|danhngon\.pro|anybooks\.vn|yerenews\.com|vtv24h\.net|thuviencntt\.com)\/[^\s)\]]*\)?/gi, ' ')
    /** Gỡ heading markdown (### Title -> Title) và định dạng **bold** / __bold__ */
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/\*\*([^*\n]+)\*\*/g, '$1')
    .replace(/__([^_\n]+)__/g, '$1');

  /** Loại bỏ các URL trần: nếu stripAllUrls=true xóa hết, ngược lại chỉ giữ domain của hệ thống */
  cleaned = cleaned.replace(/https?:\/\/[^\s)\]]+/gi, (matchedUrl) => {
    if (!stripAllUrls && ownDomainPattern.test(matchedUrl)) {
      return matchedUrl;
    }
    return '';
  });

  return cleaned
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/^\s*[\[\]()#]+\s*$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
