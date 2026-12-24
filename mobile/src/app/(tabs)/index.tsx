import { TaskFeedScreen } from '@/components/task-feed-screen';

/** Tab 1: Lowongan — pekerjaan tetap/part-time, filter reward & ketersediaan. */
export default function LowonganScreen() {
  return (
    <TaskFeedScreen
      taskType="LOWONGAN"
      title="Lowongan"
      subtitle="Pekerjaan tetap dan part-time dari mitra terverifikasi."
      showFeatured
    />
  );
}
