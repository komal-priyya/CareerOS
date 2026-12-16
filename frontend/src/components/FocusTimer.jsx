import { useEffect, useState } from "react";

function FocusTimer({ task, onClose }) {
  const [duration, setDuration] = useState(25);

  const [{ secondsLeft, isRunning }, setTimer] = useState({ secondsLeft: 25 * 60, isRunning: false });

  useEffect(() => {
    if (!isRunning) return;

    const intervalId = setInterval(() => {
      setTimer((previous) => {
        if (!previous.isRunning) return previous;
        const nextSeconds = Math.max(previous.secondsLeft - 1, 0);
        return { secondsLeft: nextSeconds, isRunning: nextSeconds > 0 };
      });
    }, 1000);

    return () => clearInterval(intervalId);
  }, [isRunning]);

  const handleDurationChange = (e) => {
  const value = e.target.value;

  setDuration(value);

  if (value !== "" && Number(value) > 0) {
    setTimer((previous) => ({ ...previous, secondsLeft: Number(value) * 60 }));
  }
};

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;

  const formattedTime = `${String(minutes).padStart(2, "0")}:${String(
    seconds
  ).padStart(2, "0")}`;

  const handleReset = () => {
  setTimer((previous) => ({
    secondsLeft: isValidDuration ? Number(duration) * 60 : previous.secondsLeft,
    isRunning: false,
  }));


};
const isValidDuration =
  duration !== "" &&
  Number.isInteger(Number(duration)) &&
  Number(duration) >= 1 &&
  Number(duration) <= 180;
  return (
    <div className="rounded-xl border bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Focus Session</h2>

        <button type="button" onClick={onClose}>
          ✕
        </button>
      </div>

      <p className="mt-3 text-gray-700 text-xl underline">Task: {task.title}</p>
      <div className="mt-5">
  <label
    htmlFor="focusDuration"
    className="mb-2 block text-sm font-medium"
  >
    Set Focus Duration (minutes)
  </label>

  <input
    id="focusDuration"
    type="number"
    min="1"
    max="180"
    value={duration}
    onChange={handleDurationChange}
    disabled={isRunning}
    className="w-32 rounded-lg border px-3 py-2"
  />
</div>

      <div className="my-8 text-center text-6xl font-bold">
        {formattedTime}
      </div>

      <div className="flex justify-center gap-3">
        <button
          type="button"
          onClick={() => setTimer((previous) => ({ ...previous, isRunning: !previous.isRunning }))}
          disabled={!isValidDuration || secondsLeft === 0}
          className="rounded-lg bg-blue-600 px-5 py-2 text-white"
        >
          {isRunning ? "Pause" : "Start"}
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="rounded-lg border px-5 py-2"
        >
          Reset
        </button>
      </div>

      {secondsLeft === 0 && (
        <p className="mt-4 text-center text-green-600">
          Focus session completed!
        </p>
      )}
    </div>
  );
}

export default FocusTimer;