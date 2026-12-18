import { useEffect, useRef } from 'react';
import { drawPlayer } from '../../components/world/pixelArtRenderer';
import type { BodyArmorTier } from '../../core/engine/derivedStats';
import { drawNamedNpcPortrait } from '../../core/render/characterSprites';
import type { NpcVisualProfile } from '../../core/render/npcVisualProfiles';
import {
  drawItemPixelIcon,
  drawSkillEmblemIcon,
} from '../../core/render/itemIcons';
import type {
  EnchantmentKind,
  InventoryItem,
  RaceId,
  ToolKind,
} from '../../core/types/saveSlot';

interface PlayerPortraitCanvasProps {
  race: RaceId;
  equippedTool: ToolKind | null;
  bodyArmorTier: BodyArmorTier;
  hasShield: boolean;
  weaponEnchantment: EnchantmentKind | null;
  capeColor?: string;
  hairColor?: string;
  size?: number;
  scale?: number;
}

export function PlayerPortraitCanvas({
  race,
  equippedTool,
  bodyArmorTier,
  hasShield,
  weaponEnchantment,
  capeColor,
  hairColor,
  size = 56,
  scale = 1.6,
}: PlayerPortraitCanvasProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(size / 2, size * 0.62);
    ctx.scale(scale, scale);
    drawPlayer(
      ctx,
      {
        x: 0,
        y: 0,
        z: 0,
        facing: 'down',
        isMoving: false,
        race,
        attackProgress: 0,
        equippedTool,
        bodyArmorTier,
        hasShield,
        weaponEnchantment,
        capeColor,
        hairColor,
      },
      0
    );
    ctx.restore();
  }, [
    race,
    equippedTool,
    bodyArmorTier,
    hasShield,
    weaponEnchantment,
    capeColor,
    hairColor,
    size,
    scale,
  ]);

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      className="block [image-rendering:pixelated]"
    />
  );
}

export function ItemIconCanvas({
  item,
  size = 28,
}: {
  item: InventoryItem;
  size?: number;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    drawItemPixelIcon(ctx, item, size);
  }, [item, size]);

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      className="block shrink-0 [image-rendering:pixelated]"
    />
  );
}

export function NpcPortraitCanvas({
  profile,
  size = 48,
}: {
  profile: NpcVisualProfile;
  size?: number;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, size, size);
    drawNamedNpcPortrait(ctx, profile, size);
  }, [profile, size]);

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      className="block shrink-0 border border-[#7A5C29] bg-[#241C18] [image-rendering:pixelated]"
    />
  );
}

export function SkillIconCanvas({
  skillId,
  size = 28,
}: {
  skillId: string;
  size?: number;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    drawSkillEmblemIcon(ctx, skillId, size);
  }, [skillId, size]);

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      className="block shrink-0 [image-rendering:pixelated]"
    />
  );
}
