import { TaskFeedScreen } from '@/components/task-feed-screen';

/** Tab 2: Gig — tugas singkat escrow dengan bukti screenshot. */
export default function GigScreen() {
  return (
    <TaskFeedScreen
      taskType="MICRO_GIG"
      title="Gig"
      subtitle="Tugas pendek. Kerjakan, kirim fotonya, uang masuk setelah dicek."
      showRewardFilter
      showHoldFilter
    />
  );
}
