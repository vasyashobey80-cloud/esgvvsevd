import sharp from 'sharp';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface TileOptions {
  tileSize: number;
  quality: number;
  outputFormat: 'jpeg' | 'png' | 'webp';
}

export interface ZoomLevel {
  level: number;
  scale: number;
  description: string;
}

const DEFAULT_TILE_OPTIONS: TileOptions = {
  tileSize: 512,
  quality: 80,
  outputFormat: 'jpeg'
};

const ZOOM_LEVELS: ZoomLevel[] = [
  { level: 0, scale: 0.125, description: 'thumbnail' },  // 1/8 size
  { level: 1, scale: 0.5, description: 'mid' },         // 1/2 size  
  { level: 2, scale: 1.0, description: 'full' }         // Full size
];

export class ImageTileProcessor {
  private uploadsDir: string;
  private tilesDir: string;

  constructor(uploadsDir = 'uploads', tilesDir = 'uploads/tiles') {
    this.uploadsDir = uploadsDir;
    this.tilesDir = tilesDir;
  }

  async ensureDirectories(planId: string): Promise<void> {
    const planTileDir = path.join(this.tilesDir, planId);
    
    try {
      await fs.access(planTileDir);
    } catch {
      await fs.mkdir(planTileDir, { recursive: true });
    }

    // Create zoom level directories
    for (const zoomLevel of ZOOM_LEVELS) {
      const zoomDir = path.join(planTileDir, `z${zoomLevel.level}`);
      try {
        await fs.access(zoomDir);
      } catch {
        await fs.mkdir(zoomDir, { recursive: true });
      }
    }
  }

  async processImageToTiles(
    inputImagePath: string, 
    planId: string, 
    options: Partial<TileOptions> = {}
  ): Promise<void> {
    const opts = { ...DEFAULT_TILE_OPTIONS, ...options };
    
    console.log(`Processing image to tiles for plan ${planId}:`);
    console.log(`  Input: ${inputImagePath}`);
    console.log(`  Tile size: ${opts.tileSize}px`);
    
    // Ensure directories exist
    await this.ensureDirectories(planId);
    
    // Get image metadata
    const image = sharp(inputImagePath);
    const metadata = await image.metadata();
    const { width = 0, height = 0 } = metadata;
    
    console.log(`  Original dimensions: ${width}x${height}`);
    
    if (width === 0 || height === 0) {
      throw new Error('Invalid image dimensions');
    }

    // Process each zoom level
    for (const zoomLevel of ZOOM_LEVELS) {
      await this.generateZoomLevelTiles(
        inputImagePath, 
        planId, 
        zoomLevel, 
        width, 
        height, 
        opts
      );
    }
    
    console.log(`✓ Generated tiles for plan ${planId}`);
  }

  private async generateZoomLevelTiles(
    inputImagePath: string,
    planId: string,
    zoomLevel: ZoomLevel,
    originalWidth: number,
    originalHeight: number,
    options: TileOptions
  ): Promise<void> {
    const scaledWidth = Math.round(originalWidth * zoomLevel.scale);
    const scaledHeight = Math.round(originalHeight * zoomLevel.scale);
    
    console.log(`  Processing zoom level ${zoomLevel.level} (${zoomLevel.description}): ${scaledWidth}x${scaledHeight}`);
    
    // Calculate number of tiles needed
    const tilesX = Math.ceil(scaledWidth / options.tileSize);
    const tilesY = Math.ceil(scaledHeight / options.tileSize);
    
    console.log(`    Generating ${tilesX}x${tilesY} = ${tilesX * tilesY} tiles`);
    
    // Resize the image to this zoom level first
    const resizedImage = sharp(inputImagePath)
      .resize(scaledWidth, scaledHeight, {
        kernel: sharp.kernel.lanczos3,
        fit: 'contain'
      });
    
    const zoomDir = path.join(this.tilesDir, planId, `z${zoomLevel.level}`);
    
    // Generate tiles
    for (let x = 0; x < tilesX; x++) {
      for (let y = 0; y < tilesY; y++) {
        const left = x * options.tileSize;
        const top = y * options.tileSize;
        
        // Calculate actual tile dimensions (handle edge tiles)
        const tileWidth = Math.min(options.tileSize, scaledWidth - left);
        const tileHeight = Math.min(options.tileSize, scaledHeight - top);
        
        const tilePath = path.join(zoomDir, `${x}_${y}.${options.outputFormat}`);
        
        try {
          await resizedImage
            .clone()
            .extract({ left, top, width: tileWidth, height: tileHeight })
            .jpeg({ quality: options.quality })
            .toFile(tilePath);
        } catch (error) {
          console.error(`Failed to generate tile ${x}_${y} at zoom level ${zoomLevel.level}:`, error);
          throw error;
        }
      }
    }
  }

  async processPDFToTiles(
    pdfPath: string,
    planId: string,
    pageIndex = 0,
    options: Partial<TileOptions> = {}
  ): Promise<void> {
    // For now, we'll handle PDFs by converting them to images first
    // This is a placeholder - you might want to use pdf-poppler or similar
    console.warn('PDF processing not yet implemented. Please upload images directly.');
    throw new Error('PDF processing not yet implemented');
  }

  async getTileInfo(planId: string): Promise<{
    zoomLevels: Array<{
      level: number;
      tilesX: number;
      tilesY: number;
      scale: number;
    }>;
    tileSize: number;
  }> {
    const planTileDir = path.join(this.tilesDir, planId);
    
    const zoomLevels = [];
    
    for (const zoomLevel of ZOOM_LEVELS) {
      const zoomDir = path.join(planTileDir, `z${zoomLevel.level}`);
      
      try {
        const files = await fs.readdir(zoomDir);
        const tileFiles = files.filter(f => f.match(/^\d+_\d+\.(jpeg|jpg|png|webp)$/));
        
        if (tileFiles.length === 0) continue;
        
        // Calculate grid size from file names
        const coords = tileFiles.map(f => {
          const [x, y] = f.split('.')[0].split('_').map(Number);
          return { x, y };
        });
        
        const tilesX = Math.max(...coords.map(c => c.x)) + 1;
        const tilesY = Math.max(...coords.map(c => c.y)) + 1;
        
        zoomLevels.push({
          level: zoomLevel.level,
          tilesX,
          tilesY,
          scale: zoomLevel.scale
        });
      } catch (error) {
        console.warn(`Could not read zoom level ${zoomLevel.level} for plan ${planId}:`, error);
      }
    }
    
    return {
      zoomLevels,
      tileSize: DEFAULT_TILE_OPTIONS.tileSize
    };
  }

  async deletePlanTiles(planId: string): Promise<void> {
    const planTileDir = path.join(this.tilesDir, planId);
    
    try {
      await fs.rm(planTileDir, { recursive: true, force: true });
      console.log(`✓ Deleted tiles for plan ${planId}`);
    } catch (error) {
      console.warn(`Could not delete tiles for plan ${planId}:`, error);
    }
  }
}

// Export singleton instance
export const imageTileProcessor = new ImageTileProcessor();