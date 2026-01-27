import { runOnJS } from "react-native-reanimated";

export function scheduleOnRN<T extends (...args: any[]) => any>(
  fn: T,
  ...args: Parameters<T>
): void {
  "worklet";
  runOnJS(fn)(...args);
}
