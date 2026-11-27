/**
 * Devuelve la URL correcta para un asset, funcionando tanto en localhost
 * como en subdirectorios de servidor (ej: /public/tycapge/).
 *
 * Con base: './' en vite.config.ts, import.meta.env.BASE_URL será './'
 * en producción, lo que hace las rutas relativas al index.html.
 */
export function assetUrl(path: string): string {
  // path debe empezar con 'assets/...' (sin slash inicial)
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  const base = import.meta.env.BASE_URL ?? './';
  // Normalizar: base siempre termina en /
  const normalBase = base.endsWith('/') ? base : base + '/';
  return normalBase + cleanPath;
}

export class ResourceManager {
  private static instance: ResourceManager;
  private imageCache = new Map<string, HTMLImageElement>();
  private pendingPromises = new Map<string, Promise<HTMLImageElement>>();

  private constructor() {}

  public static getInstance(): ResourceManager {
    if (!ResourceManager.instance) {
      ResourceManager.instance = new ResourceManager();
    }
    return ResourceManager.instance;
  }

  public async loadImage(url: string): Promise<HTMLImageElement> {
    if (this.imageCache.has(url)) {
      return this.imageCache.get(url)!;
    }

    if (this.pendingPromises.has(url)) {
      return this.pendingPromises.get(url)!;
    }

    const promise = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        this.imageCache.set(url, img);
        this.pendingPromises.delete(url);
        resolve(img);
      };
      img.onerror = (e) => {
        console.error(`[ResourceManager] Error loading image: ${url}`, e);
        this.pendingPromises.delete(url);
        const fallback = new Image();
        fallback.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
        resolve(fallback);
      };
      img.src = url;
    });

    this.pendingPromises.set(url, promise);
    return promise;
  }

  public getImageSync(url: string): HTMLImageElement | null {
    return this.imageCache.get(url) || null;
  }

  public clear(): void {
    this.imageCache.clear();
  }
}
