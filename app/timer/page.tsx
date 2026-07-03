import TimerScreen from "@/components/session/timer/TimerScreen";

export const metadata = {
  title: "Timer · Pomodoro Focus",
};

export default function TimerPage() {
  return (
    <main className="flex min-h-full flex-1 flex-col">
      <TimerScreen />
    </main>
  );
}
