"use client";
import { ChartCard, FuelConsumptionCard, FuelIndexCard, RunningHourCard } from "@/components/cards";
import VehicleListCard from "@/components/EquipmentListCard";

export default function Dashboard() {
  return (
    <div className="grid-dash">
      <RunningHourCard area="a" />
      <FuelIndexCard area="b" />
      <FuelConsumptionCard area="c" />
      <ChartCard area="g" />
      <VehicleListCard area="l" />
    </div>
  );
}