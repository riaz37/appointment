import AppointmentOverview from "./AppointmentOverview";
import NextAppointment from "./NextAppointment";

function ActivityOverview() {
  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <AppointmentOverview />
      <NextAppointment />
    </div>
  );
}
export default ActivityOverview;
