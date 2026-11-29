// Tiny shape-based icons so the app needs no icon font.
import React from 'react';
import { View } from 'react-native';

interface Props {
  name: 'play' | 'pause' | 'next' | 'prev' | 'close';
  size?: number;
  color: string;
}

function Triangle({ size, color, flip }: { size: number; color: string; flip?: boolean }) {
  return (
    <View
      style={{
        width: 0,
        height: 0,
        borderTopWidth: size / 2,
        borderBottomWidth: size / 2,
        borderTopColor: 'transparent',
        borderBottomColor: 'transparent',
        [flip ? 'borderRightWidth' : 'borderLeftWidth']: size * 0.85,
        [flip ? 'borderRightColor' : 'borderLeftColor']: color,
      }}
    />
  );
}

export default function Icon({ name, size = 24, color }: Props) {
  if (name === 'play') {
    return (
      <View style={{ marginLeft: size * 0.15 }}>
        <Triangle size={size} color={color} />
      </View>
    );
  }
  if (name === 'pause') {
    const bar = { width: size * 0.28, height: size, backgroundColor: color, borderRadius: 2 };
    return (
      <View style={{ flexDirection: 'row', gap: size * 0.22 }}>
        <View style={bar} />
        <View style={bar} />
      </View>
    );
  }
  if (name === 'next' || name === 'prev') {
    const flip = name === 'prev';
    const bar = <View style={{ width: size * 0.16, height: size, backgroundColor: color, borderRadius: 1 }} />;
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
        {flip && bar}
        <Triangle size={size} color={color} flip={flip} />
        {!flip && bar}
      </View>
    );
  }
  // close
  const line = { position: 'absolute' as const, width: size, height: Math.max(2, size * 0.12), backgroundColor: color, borderRadius: 2 };
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[line, { transform: [{ rotate: '45deg' }] }]} />
      <View style={[line, { transform: [{ rotate: '-45deg' }] }]} />
    </View>
  );
}
