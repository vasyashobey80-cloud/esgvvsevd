import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, StyleSheet, Dimensions, Text } from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  runOnJS,
} from 'react-native-reanimated';
import { useQuery } from '@tanstack/react-query';
import { getApiUrl } from '@/lib/query-client';

export interface TileInfo {
  zoomLevels: Array<{
    level: number;
    tilesX: number;
    tilesY: number;
    scale: number;
  }>;
  tileSize: number;
}

export interface TiledPlanViewerProps {
  planId: string;
  scale: Animated.SharedValue<number>;
  translateX: Animated.SharedValue<number>;
  translateY: Animated.SharedValue<number>;
  containerWidth: number;
  containerHeight: number;
  onTileLoadError?: (error: Error) => void;
  onTileLoadSuccess?: () => void;
  fallbackImageUri?: string;
}

interface VisibleTile {
  x: number;
  y: number;
  zoomLevel: number;
  uri: string;
  key: string;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Calculate the optimal zoom level based on current scale
function getOptimalZoomLevel(scale: number, availableZoomLevels: TileInfo['zoomLevels']): number {
  if (availableZoomLevels.length === 0) return 0;

  // Find the zoom level that best matches the current scale
  let bestLevel = 0;
  let bestDiff = Infinity;

  for (const level of availableZoomLevels) {
    const diff = Math.abs(level.scale - scale);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestLevel = level.level;
    }
  }

  return bestLevel;
}

// Calculate which tiles are visible in the viewport
function getVisibleTiles(
  zoomLevel: number,
  scale: number,
  translateX: number,
  translateY: number,
  containerWidth: number,
  containerHeight: number,
  tileInfo: TileInfo
): VisibleTile[] {
  const levelInfo = tileInfo.zoomLevels.find(l => l.level === zoomLevel);
  if (!levelInfo) return [];

  const { tilesX, tilesY, scale: levelScale } = levelInfo;
  const { tileSize } = tileInfo;
  
  // Calculate effective scale (how much the image is zoomed)
  const effectiveScale = scale * levelScale;
  
  // Calculate the actual size of each tile on screen
  const tileDisplaySize = tileSize * effectiveScale;
  
  // Calculate viewport bounds in tile coordinates
  const viewportLeft = -translateX;
  const viewportTop = -translateY;
  const viewportRight = viewportLeft + containerWidth;
  const viewportBottom = viewportTop + containerHeight;
  
  // Convert viewport bounds to tile indices
  const startTileX = Math.max(0, Math.floor(viewportLeft / tileDisplaySize));
  const endTileX = Math.min(tilesX - 1, Math.ceil(viewportRight / tileDisplaySize));
  const startTileY = Math.max(0, Math.floor(viewportTop / tileDisplaySize));
  const endTileY = Math.min(tilesY - 1, Math.ceil(viewportBottom / tileDisplaySize));
  
  const visibleTiles: VisibleTile[] = [];
  
  for (let x = startTileX; x <= endTileX; x++) {
    for (let y = startTileY; y <= endTileY; y++) {
      const uri = `${getApiUrl()}/uploads/tiles/${planId}/z${zoomLevel}/${x}_${y}.jpeg`;
      visibleTiles.push({
        x,
        y,
        zoomLevel,
        uri,
        key: `${zoomLevel}-${x}-${y}`,
      });
    }
  }
  
  return visibleTiles;
}

export function TiledPlanViewer({
  planId,
  scale,
  translateX,
  translateY,
  containerWidth,
  containerHeight,
  onTileLoadError,
  onTileLoadSuccess,
  fallbackImageUri,
}: TiledPlanViewerProps) {
  const [currentZoomLevel, setCurrentZoomLevel] = useState(0);
  const [visibleTiles, setVisibleTiles] = useState<VisibleTile[]>([]);
  const [tilesLoaded, setTilesLoaded] = useState(new Set<string>());
  const [tilesErrored, setTilesErrored] = useState(new Set<string>());

  // Fetch tile information
  const { data: tileInfo, isLoading: tileInfoLoading, error: tileInfoError } = useQuery<TileInfo>({
    queryKey: ['planTiles', planId],
    queryFn: async () => {
      const response = await fetch(`${getApiUrl()}/api/plans/${planId}/tiles`);
      if (!response.ok) {
        throw new Error('Failed to fetch tile info');
      }
      return response.json();
    },
    enabled: !!planId,
  });

  // Update visible tiles when scale/position changes
  const updateVisibleTiles = useCallback(() => {
    if (!tileInfo || tileInfo.zoomLevels.length === 0) return;

    const currentScale = scale.value;
    const currentTranslateX = translateX.value;
    const currentTranslateY = translateY.value;
    
    const optimalZoomLevel = getOptimalZoomLevel(currentScale, tileInfo.zoomLevels);
    
    const newVisibleTiles = getVisibleTiles(
      optimalZoomLevel,
      currentScale,
      currentTranslateX,
      currentTranslateY,
      containerWidth,
      containerHeight,
      tileInfo
    );
    
    setCurrentZoomLevel(optimalZoomLevel);
    setVisibleTiles(newVisibleTiles);
  }, [tileInfo, scale, translateX, translateY, containerWidth, containerHeight, planId]);

  // Set up reactive updates to visible tiles
  useEffect(() => {
    updateVisibleTiles();
  }, [updateVisibleTiles]);

  // Create animated style for container
  const animatedStyle = useAnimatedStyle(() => {
    // Trigger update on JS thread when values change significantly
    const scaleValue = scale.value;
    const xValue = translateX.value;
    const yValue = translateY.value;
    
    // Throttle updates to avoid excessive re-renders
    const shouldUpdate = Math.abs(scaleValue - (updateVisibleTiles as any).lastScale || 0) > 0.1 ||
                        Math.abs(xValue - (updateVisibleTiles as any).lastX || 0) > 20 ||
                        Math.abs(yValue - (updateVisibleTiles as any).lastY || 0) > 20;
    
    if (shouldUpdate) {
      (updateVisibleTiles as any).lastScale = scaleValue;
      (updateVisibleTiles as any).lastX = xValue;
      (updateVisibleTiles as any).lastY = yValue;
      runOnJS(updateVisibleTiles)();
    }

    return {
      transform: [
        { translateX: xValue },
        { translateY: yValue },
        { scale: scaleValue },
      ],
    };
  }, [updateVisibleTiles]);

  // Handle tile load events
  const handleTileLoad = useCallback((tileKey: string) => {
    setTilesLoaded(prev => new Set(prev).add(tileKey));
    onTileLoadSuccess?.();
  }, [onTileLoadSuccess]);

  const handleTileError = useCallback((tileKey: string, error: any) => {
    console.warn(`Failed to load tile ${tileKey}:`, error);
    setTilesErrored(prev => new Set(prev).add(tileKey));
    onTileLoadError?.(new Error(`Failed to load tile ${tileKey}`));
  }, [onTileLoadError]);

  // Render low-resolution background
  const backgroundTiles = useMemo(() => {
    if (!tileInfo || tileInfo.zoomLevels.length === 0) return [];
    
    // Always show zoom level 0 (thumbnail) as background
    const backgroundLevel = tileInfo.zoomLevels.find(l => l.level === 0);
    if (!backgroundLevel) return [];
    
    return getVisibleTiles(
      0, // Always use zoom level 0 for background
      scale.value,
      translateX.value,
      translateY.value,
      containerWidth * 2, // Slightly larger area for background
      containerHeight * 2,
      tileInfo
    );
  }, [tileInfo, containerWidth, containerHeight]);

  if (tileInfoLoading) {
    return (
      <View style={[styles.container, { width: containerWidth, height: containerHeight }]}>
        <Text style={styles.loadingText}>Loading plan...</Text>
      </View>
    );
  }

  if (tileInfoError || !tileInfo) {
    return (
      <View style={[styles.container, { width: containerWidth, height: containerHeight }]}>
        {fallbackImageUri ? (
          <Image
            source={{ uri: fallbackImageUri }}
            style={styles.fallbackImage}
            contentFit="contain"
          />
        ) : (
          <Text style={styles.errorText}>Failed to load plan tiles</Text>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.container, { width: containerWidth, height: containerHeight }]}>
      <Animated.View style={[styles.tilesContainer, animatedStyle]}>
        {/* Background layer (low-res) */}
        {backgroundTiles.map(tile => (
          <TileImage
            key={`bg-${tile.key}`}
            tile={tile}
            tileSize={tileInfo.tileSize}
            zIndex={1}
            onLoad={() => {}}
            onError={() => {}}
            opacity={currentZoomLevel > 0 ? 0.5 : 1.0}
          />
        ))}
        
        {/* High-resolution tiles */}
        {visibleTiles.map(tile => (
          <TileImage
            key={tile.key}
            tile={tile}
            tileSize={tileInfo.tileSize}
            zIndex={2}
            onLoad={() => handleTileLoad(tile.key)}
            onError={(error) => handleTileError(tile.key, error)}
            opacity={1.0}
          />
        ))}
      </Animated.View>
    </View>
  );
}

interface TileImageProps {
  tile: VisibleTile;
  tileSize: number;
  zIndex: number;
  onLoad: () => void;
  onError: (error: any) => void;
  opacity: number;
}

function TileImage({ tile, tileSize, zIndex, onLoad, onError, opacity }: TileImageProps) {
  const left = tile.x * tileSize;
  const top = tile.y * tileSize;

  return (
    <Image
      source={{ uri: tile.uri }}
      style={[
        styles.tile,
        {
          position: 'absolute',
          left,
          top,
          width: tileSize,
          height: tileSize,
          zIndex,
          opacity,
        },
      ]}
      contentFit="cover"
      onLoad={onLoad}
      onError={onError}
      // Use expo-image caching
      cachePolicy="memory-disk"
      priority="high"
      transition={200}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: '#f5f5f5',
  },
  tilesContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  tile: {
    borderWidth: 0,
  },
  fallbackImage: {
    width: '100%',
    height: '100%',
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#666',
  },
  errorText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#ff0000',
  },
});