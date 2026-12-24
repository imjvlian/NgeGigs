import { TaskFeedScreen } from '@/components/task-feed-screen';

/** Tab 2: Gig — tugas singkat escrow dengan bukti screenshot. */
export default function GigScreen() {
  return (
    <TaskFeedScreen
      taskType="MICRO_GIG"
      title="Gig"
      subtitle="Tugas singkat berbukti screenshot, reward masuk setelah review."
      showRewardFilter
      showHoldFilter
    />
  );
}
