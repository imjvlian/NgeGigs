import { TaskFeedScreen } from '@/components/task-feed-screen';

/** Tab 2: Micro-Gig — tugas singkat escrow dengan bukti screenshot. */
export default function MicroGigScreen() {
  return (
    <TaskFeedScreen
      taskType="MICRO_GIG"
      title="Micro-Gig"
      subtitle="Tugas singkat berbukti screenshot, reward masuk setelah review."
      showRewardFilter
      showHoldFilter
    />
  );
}
