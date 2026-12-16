<template>
  <div class="wrapped-decor" aria-hidden="true">
    <span
      v-for="(item, index) in WRAPPED_SHAPES[shape] || []"
      :key="index"
      class="w-shape"
      :style="{
        left: item.x != null ? `${item.x}cqw` : undefined,
        right: item.r != null ? `${item.r}cqw` : undefined,
        top: item.y != null ? `${item.y}cqh` : undefined,
        bottom: item.b != null ? `${item.b}cqh` : undefined,
        width: `${item.w}cqw`,
        height: `${item.h ?? item.w}cqw`,
        borderRadius: item.round ? '50%' : `${item.corner ?? 0}cqw`,
        background: item.ring ? 'transparent' : color,
        border: item.ring ? `${item.ring}cqw solid ${color}` : undefined,
        opacity: item.opacity ?? 1,
        transform: item.rotate ? `rotate(${item.rotate}deg)` : undefined,
      }"
    />
  </div>
</template>

<script setup lang="ts">
import { WRAPPED_SHAPES, type WrappedSlide } from '~/app/utils/wrapped'

defineProps<{ shape: WrappedSlide['shape'], color: string }>()
</script>

<style scoped>
.wrapped-decor { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.w-shape { position: absolute; display: block; box-sizing: border-box; }
</style>
