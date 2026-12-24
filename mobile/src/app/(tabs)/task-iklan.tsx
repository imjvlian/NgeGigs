import { TaskFeedScreen } from '@/components/task-feed-screen';

/** Tab 3: Task Iklan — CPA dengan masa hold 24–72 jam. */
export default function TaskIklanScreen() {
  return (
    <TaskFeedScreen
      taskType="AD_CPA"
      title="Task Iklan"
      subtitle="Selesaikan misi brand, reward melewati masa hold sebelum cair."
      showRewardFilter
      showHoldFilter
    />
  );
}
