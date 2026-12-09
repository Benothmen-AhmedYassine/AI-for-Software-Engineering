import { useState } from "react";
import Header from "./components/Header.jsx";
import FeatureForm from "./components/FeatureForm.jsx";
import UserStoryList from "./components/UserStoryList.jsx";
import TaskBreakdown from "./components/TaskBreakdown.jsx";
import StatusBanner from "./components/StatusBanner.jsx";
import { generateUserStories, breakDownTasks, storyToText } from "./api.js";

export default function App() {
  const [stories, setStories] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [taskResult, setTaskResult] = useState(null);
  const [status, setStatus] = useState({ loading: false, error: null, source: null, warning: null });

  async function run(action, onSuccess) {
    setStatus({ loading: true, error: null, source: null, warning: null });
    try {
      const result = await action();
      onSuccess(result);
      setStatus({
        loading: false,
        error: null,
        source: result.source,
        model: result.model ?? null,
        warning: result.warning ?? null,
      });
    } catch (error) {
      setStatus({ loading: false, error: error.message, source: null, warning: null });
    }
  }

  // Module 1
  function handleGenerate(feature) {
    run(
      () => generateUserStories(feature),
      (result) => {
        setStories(result.stories);
        setSelectedIndex(null);
        setTaskResult(null);
      },
    );
  }

  // Module 2
  function handleBreakDown(index) {
    setSelectedIndex(index);
    run(
      () => breakDownTasks(storyToText(stories[index])),
      (result) => setTaskResult(result),
    );
  }

  return (
    <div className="app">
      <Header />
      <main>
        <FeatureForm onSubmit={handleGenerate} disabled={status.loading} />
        <StatusBanner {...status} />
        <UserStoryList
          stories={stories}
          selectedIndex={selectedIndex}
          onBreakDown={handleBreakDown}
          disabled={status.loading}
        />
        {taskResult && selectedIndex !== null && (
          <TaskBreakdown story={stories[selectedIndex]} result={taskResult} />
        )}
      </main>
    </div>
  );
}
