// Mobile versions of the dashboard's recharts charts, drawn with react-native-svg.
// Tap or drag across a chart to read a day's values (web: hover tooltip).
import React, {useMemo, useState} from 'react';
import {GestureResponderEvent, LayoutChangeEvent, StyleSheet, Text, View} from 'react-native';
import Svg, {Defs, G, Line, LinearGradient, Path, Rect, Stop, Text as SvgText} from 'react-native-svg';
import {spacing, tabular, useUi} from '../../components/ui';

export interface ChartPoint {
  /** Short axis label, e.g. "4 Dec". */
  label: string;
  /** Tooltip heading, e.g. "Thu, 4 Dec". */
  full: string;
  values: Record<string, number>;
}

export interface Series {
  key: string;
  name: string;
  color: string;
  dashed?: boolean;
}

const HEIGHT = 200;
const PAD = {top: 10, right: 8, bottom: 24};

/** 0 and a rounded top value split into four steps (recharts-like "nice" ticks). */
function niceTicks(max: number, integer: boolean): number[] {
  if (max <= 0) return [0, 1, 2, 3, 4].map(n => (integer ? n : n / 4));
  const rough = max / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)));
  const step = [1, 2, 2.5, 5, 10].map(m => m * magnitude).find(s => s >= rough) ?? rough;
  const finalStep = integer ? Math.max(1, Math.ceil(step)) : step;
  return [0, 1, 2, 3, 4].map(n => n * finalStep);
}

const compact = (value: number) => {
  const abs = Math.abs(value);
  if (abs >= 1e6) return `${Number((value / 1e6).toFixed(1))}M`;
  if (abs >= 1e3) return `${Number((value / 1e3).toFixed(1))}k`;
  return `${Math.round(value)}`;
};

function useChartFrame(points: ChartPoint[], top: number, integer: boolean) {
  const [width, setWidth] = useState(0);
  const ticks = useMemo(() => niceTicks(top, integer), [top, integer]);
  const axisWidth = Math.max(28, compact(ticks[4]).length * 7 + 10);
  const plotWidth = Math.max(0, width - axisWidth - PAD.right);
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const y = (value: number) => PAD.top + plotHeight - (value / (ticks[4] || 1)) * plotHeight;
  const labelEvery = Math.max(1, Math.ceil(points.length / Math.max(1, Math.floor(plotWidth / 52))));
  return {
    width,
    onLayout: (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width),
    ticks,
    axisWidth,
    plotWidth,
    plotHeight,
    y,
    labelEvery,
  };
}

function Tooltip({point, series, format}: {point: ChartPoint; series: Series[]; format: (value: number) => string}) {
  const ui = useUi();
  return (
    <View style={[styles.tooltip, {backgroundColor: ui.subtle, borderColor: ui.hairline}]} accessibilityLiveRegion="polite">
      <Text style={[styles.tooltipTitle, {color: ui.text}]}>{point.full}</Text>
      <View style={styles.tooltipValues}>
        {series.map(item => (
          <View key={item.key} style={styles.tooltipValue}>
            <View style={[styles.swatch, {backgroundColor: item.color}]} />
            <Text style={[styles.tooltipText, {color: ui.muted}]}>{item.name}</Text>
            <Text style={[styles.tooltipText, tabular, {color: ui.text, fontWeight: '700'}]}>{format(point.values[item.key] ?? 0)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function Hint() {
  const ui = useUi();
  return <Text style={[styles.hint, {color: ui.muted}]}>Tap a day to see its figures</Text>;
}

function Axis({frame}: {frame: ReturnType<typeof useChartFrame>}) {
  const ui = useUi();
  return (
    <G>
      {frame.ticks.map(tick => (
        <G key={tick}>
          <Line x1={frame.axisWidth} x2={frame.axisWidth + frame.plotWidth} y1={frame.y(tick)} y2={frame.y(tick)} stroke={ui.hairline} strokeWidth={1} />
          <SvgText x={frame.axisWidth - 6} y={frame.y(tick) + 3.5} fontSize={10} fill={ui.muted} textAnchor="end">
            {compact(tick)}
          </SvgText>
        </G>
      ))}
    </G>
  );
}

/** Selects the nearest day under the finger. */
function useTouch(count: number, frame: ReturnType<typeof useChartFrame>, slot: (index: number) => number) {
  const [active, setActive] = useState<number | null>(null);
  const pick = (event: GestureResponderEvent) => {
    if (!count || frame.plotWidth <= 0) return;
    const x = event.nativeEvent.locationX;
    let best = 0;
    let distance = Infinity;
    for (let i = 0; i < count; i++) {
      const d = Math.abs(slot(i) - x);
      if (d < distance) {
        distance = d;
        best = i;
      }
    }
    setActive(best);
  };
  const handlers = {
    onStartShouldSetResponder: () => true,
    onResponderGrant: pick,
    onResponderMove: pick,
    onResponderTerminationRequest: () => true,
  };
  return {active, handlers};
}

/** Stacked bars per day (web "Arrivals per day"). */
export function StackedBarChart({
  points,
  series,
  format = value => Math.round(value).toLocaleString(),
  accessibilityLabel,
}: {
  points: ChartPoint[];
  series: Series[];
  format?: (value: number) => string;
  accessibilityLabel: string;
}) {
  const ui = useUi();
  const top = Math.max(0, ...points.map(point => series.reduce((sum, item) => sum + (point.values[item.key] ?? 0), 0)));
  const frame = useChartFrame(points, top, true);
  const slotWidth = points.length ? frame.plotWidth / points.length : 0;
  const barWidth = Math.max(2, Math.min(26, slotWidth * 0.62));
  const center = (index: number) => frame.axisWidth + slotWidth * index + slotWidth / 2;
  const touch = useTouch(points.length, frame, center);

  return (
    <View>
      {touch.active !== null && points[touch.active] ? <Tooltip point={points[touch.active]} series={series} format={format} /> : <Hint />}
      <View onLayout={frame.onLayout} style={{height: HEIGHT}} {...touch.handlers} accessible accessibilityLabel={accessibilityLabel}>
        {frame.width > 0 && (
          <Svg width={frame.width} height={HEIGHT}>
            <Axis frame={frame} />
            {touch.active !== null && (
              <Rect x={center(touch.active) - slotWidth / 2 + 1} y={PAD.top} width={Math.max(0, slotWidth - 2)} height={frame.plotHeight} rx={6} fill={ui.subtle} />
            )}
            {points.map((point, index) => {
              let base = 0;
              const stackTotal = series.reduce((sum, item) => sum + (point.values[item.key] ?? 0), 0);
              return (
                <G key={index}>
                  {series.map(item => {
                    const value = point.values[item.key] ?? 0;
                    if (value <= 0) return null;
                    const yTop = frame.y(base + value);
                    const height = frame.y(base) - yTop;
                    base += value;
                    const isTop = base >= stackTotal;
                    return isTop ? (
                      <Path
                        key={item.key}
                        d={roundedTop(center(index) - barWidth / 2, yTop, barWidth, height, Math.min(4, barWidth / 2, height))}
                        fill={item.color}
                      />
                    ) : (
                      <Rect key={item.key} x={center(index) - barWidth / 2} y={yTop} width={barWidth} height={height} fill={item.color} />
                    );
                  })}
                  {index % frame.labelEvery === 0 && (
                    <SvgText x={center(index)} y={HEIGHT - 6} fontSize={10} fill={ui.muted} textAnchor="middle">
                      {point.label}
                    </SvgText>
                  )}
                </G>
              );
            })}
          </Svg>
        )}
      </View>
    </View>
  );
}

function roundedTop(x: number, y: number, w: number, h: number, r: number) {
  return `M${x},${y + h} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + w - r},${y} Q${x + w},${y} ${x + w},${y + r} L${x + w},${y + h} Z`;
}

/** Filled area for the first series and lines for the rest (web "Distance per day"). */
export function AreaLineChart({
  points,
  series,
  format,
  accessibilityLabel,
}: {
  points: ChartPoint[];
  series: Series[];
  format: (value: number) => string;
  accessibilityLabel: string;
}) {
  const ui = useUi();
  const top = Math.max(0, ...points.flatMap(point => series.map(item => point.values[item.key] ?? 0)));
  const frame = useChartFrame(points, top, false);
  const x = (index: number) =>
    points.length <= 1 ? frame.axisWidth + frame.plotWidth / 2 : frame.axisWidth + (frame.plotWidth * index) / (points.length - 1);
  const touch = useTouch(points.length, frame, x);
  const line = (key: string) => points.map((point, index) => `${index ? 'L' : 'M'}${x(index)},${frame.y(point.values[key] ?? 0)}`).join(' ');
  const [area, ...lines] = series;
  const gradientId = 'dashboard-area';

  return (
    <View>
      {touch.active !== null && points[touch.active] ? <Tooltip point={points[touch.active]} series={series} format={format} /> : <Hint />}
      <View onLayout={frame.onLayout} style={{height: HEIGHT}} {...touch.handlers} accessible accessibilityLabel={accessibilityLabel}>
        {frame.width > 0 && points.length > 0 && (
          <Svg width={frame.width} height={HEIGHT}>
            <Defs>
              <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={area.color} stopOpacity={0.24} />
                <Stop offset="1" stopColor={area.color} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Axis frame={frame} />
            {touch.active !== null && (
              <Line x1={x(touch.active)} x2={x(touch.active)} y1={PAD.top} y2={PAD.top + frame.plotHeight} stroke={ui.hairline} strokeWidth={1} />
            )}
            <Path d={`${line(area.key)} L${x(points.length - 1)},${frame.y(0)} L${x(0)},${frame.y(0)} Z`} fill={`url(#${gradientId})`} />
            <Path d={line(area.key)} stroke={area.color} strokeWidth={2.25} fill="none" strokeLinejoin="round" strokeLinecap="round" />
            {lines.map(item => (
              <Path key={item.key} d={line(item.key)} stroke={item.color} strokeWidth={1.75} fill="none" strokeDasharray={item.dashed ? '5 5' : undefined} />
            ))}
            {touch.active !== null &&
              series.map(item => (
                <G key={item.key}>
                  <Rect
                    x={x(touch.active!) - 4}
                    y={frame.y(points[touch.active!].values[item.key] ?? 0) - 4}
                    width={8}
                    height={8}
                    rx={4}
                    fill={item.color}
                    stroke={ui.surface}
                    strokeWidth={2}
                  />
                </G>
              ))}
            {points.map((point, index) =>
              index % frame.labelEvery === 0 ? (
                <SvgText key={index} x={x(index)} y={HEIGHT - 6} fontSize={10} fill={ui.muted} textAnchor="middle">
                  {point.label}
                </SvgText>
              ) : null,
            )}
          </Svg>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tooltip: {marginHorizontal: spacing.lg, marginBottom: spacing.xs, paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: 10, borderWidth: 1, minHeight: 50},
  tooltipTitle: {fontSize: 12, fontWeight: '700'},
  tooltipValues: {flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.md, rowGap: 2, marginTop: 4},
  tooltipValue: {flexDirection: 'row', alignItems: 'center', gap: 5},
  swatch: {width: 8, height: 8, borderRadius: 2},
  tooltipText: {fontSize: 12},
  hint: {fontSize: 11, marginHorizontal: spacing.lg, marginBottom: spacing.xs, minHeight: 50, textAlignVertical: 'center', paddingTop: 18},
});
