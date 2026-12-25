import { Plus } from "lucide-react";
import { useState } from "react";
import { useDashboard } from "../../api/dashboard";
import { Waiting } from "../../components/EmptyState";
import { DealForm } from "../deals/DealForm";
import styles from "./Dashboard.module.css";
import { FollowUps } from "./FollowUps";
import { Funnel } from "./Funnel";
import { Greeting } from "./Greeting";
import { KeyFigures } from "./KeyFigures";
import { PipelineByStage } from "./PipelineByStage";
import { RecentActivity } from "./RecentActivity";
import { RevenueChart } from "./RevenueChart";
import { WonLostChart } from "./WonLostChart";

export function DashboardPage() {
  const { data, error } = useDashboard();
  const [adding, setAdding] = useState(false);
  return (
    <>
      <title>Dashboard · Accountable</title>
      {!data ? (
        <Waiting error={error} />
      ) : (
        <>
          <header className={styles.top}>
            <Greeting greeting={data.greeting} />
            <button className="btn btn-primary" onClick={() => setAdding(true)}>
              <Plus size={16} strokeWidth={2.2} aria-hidden /> Add deal
            </button>
          </header>
          <div className={`panel ${styles.hero}`}>
            <KeyFigures figures={data.figures} monthly={data.monthly} />
            <RevenueChart monthly={data.monthly} total={data.figures.won_12_months} />
          </div>
          <div className={styles.three}>
            <Funnel funnel={data.funnel} />
            <WonLostChart monthly={data.monthly} />
            <PipelineByStage stages={data.pipeline_by_stage} figures={data.figures} />
          </div>
          <div className={styles.two}>
            <FollowUps followUps={data.follow_ups} />
            <RecentActivity recent={data.recent} />
          </div>
        </>
      )}
      {adding && <DealForm onClose={() => setAdding(false)} />}
    </>
  );
}
