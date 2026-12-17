"use client";
import { ActiveCard, AvgFuelCard, HistoryCard, ParameterCard, TodayOpsCard, TotalOpsCard } from "@/components/cards";
import VehicleListCard from "@/components/VehicleListCard";

export default function Dashboard() {
  return (
    <div className="grid-dash">
      <ActiveCard area="a" />
      <AvgFuelCard area="b" />
      <TotalOpsCard area="c" />
      <TodayOpsCard area="d" />
      <ParameterCard area="p" />
      <HistoryCard area="g" />
      <VehicleListCard area="l" />
    </div>
  );
}
