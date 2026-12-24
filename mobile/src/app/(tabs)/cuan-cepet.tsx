import { TaskFeedScreen } from '@/components/task-feed-screen';

/** Tab 3: Cuan Cepet — misi berhadiah dengan masa hold 24–72 jam. */
export default function CuanCepetScreen() {
  return (
    <TaskFeedScreen
      taskType="AD_CPA"
      title="Cuan Cepet"
      subtitle="Kerjakan tugas dari brand. Uang masuk setelah masa tunggu selesai."
      showRewardFilter
      showHoldFilter
    />
  );
}
