"use client";

import { AppointmentConfirmationModal } from "@/components/appointments/AppointmentConfirmationModal";
import BookingConfirmationStep from "@/components/appointments/BookingConfirmationStep";
import ProviderSelectionStep from "@/components/appointments/ProviderSelectionStep";
import ProgressSteps from "@/components/appointments/ProgressSteps";
import TimeSelectionStep from "@/components/appointments/TimeSelectionStep";
import Navbar from "@/components/Navbar";
import { useBookAppointment, useCustomerAppointments } from "@/hooks/use-appointment";
import { format } from "date-fns";
import { useState } from "react";
import { toast } from "sonner";
import { useUser } from "@clerk/nextjs";

export default function AppointmentsPageClient() {
  // state management for the booking process - this could be done with something like Zustand for larger apps
  const [selectedProviderId, setSelectedProviderId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [currentStep, setCurrentStep] = useState(1); // 1: select provider, 2: select time, 3: confirm
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);
  const [bookedAppointment, setBookedAppointment] = useState<any>(null);

  const { user } = useUser();
  const bookAppointmentMutation = useBookAppointment();
  const { data: customerAppointments = [] } = useCustomerAppointments(
    user?.emailAddresses[0]?.emailAddress,
    undefined
  );
  
  // Type assertion for appointments
  type Appointment = {
    id: string;
    providerName: string;
    providerImageUrl: string;
    businessName?: string;
    reason: string;
    date: string;
    time: string;
  };
  
  const appointments = (customerAppointments as Appointment[]) || [];

  const handleSelectProvider = (providerId: string) => {
    setSelectedProviderId(providerId);

    // reset the state when provider changes
    setSelectedDate("");
    setSelectedTime("");
    setSelectedType("");
  };

  const handleBookAppointment = async () => {
    if (!selectedProviderId || !selectedDate || !selectedTime) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (!user?.emailAddresses[0]?.emailAddress) {
      toast.error("Please sign in to book an appointment");
      return;
    }

    bookAppointmentMutation.mutate(
      {
        providerId: selectedProviderId,
        date: selectedDate,
        time: selectedTime,
        reason: selectedType || "General appointment",
        customerEmail: user.emailAddresses[0].emailAddress,
        customerName: `${user.firstName || ""} ${user.lastName || ""}`.trim(),
      },
      {
        onSuccess: async (appointment) => {
          // store the appointment details to show in the modal
          setBookedAppointment(appointment);

          try {
            const emailResponse = await fetch("/api/send-appointment-email", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                userEmail: appointment.customerEmail,
                providerName: appointment.providerName,
                businessName: appointment.businessName,
                appointmentDate: format(new Date(appointment.date), "EEEE, MMMM d, yyyy"),
                appointmentTime: appointment.time,
                appointmentType: appointment.reason || selectedType || "General appointment",
                duration: "30 min",
                price: "Contact provider for pricing",
              }),
            });

            if (!emailResponse.ok) console.error("Failed to send confirmation email");
          } catch (error) {
            console.error("Error sending confirmation email:", error);
          }

          // show the success modal
          setShowConfirmationModal(true);

          // reset form
          setSelectedProviderId(null);
          setSelectedDate("");
          setSelectedTime("");
          setSelectedType("");
          setCurrentStep(1);
        },
        onError: (error) => toast.error(`Failed to book appointment: ${error.message}`),
      }
    );
  };

  return (
    <>
      <Navbar />

      <div className="max-w-7xl mx-auto px-6 py-8 pt-24">
        {/* header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Book an Appointment</h1>
          <p className="text-muted-foreground">Find and book with verified service providers</p>
        </div>

        <ProgressSteps currentStep={currentStep} />

        {currentStep === 1 && (
          <ProviderSelectionStep
            selectedProviderId={selectedProviderId}
            onContinue={() => setCurrentStep(2)}
            onSelectProvider={handleSelectProvider}
          />
        )}

        {currentStep === 2 && selectedProviderId && (
          <TimeSelectionStep
            selectedProviderId={selectedProviderId}
            selectedDate={selectedDate}
            selectedTime={selectedTime}
            selectedType={selectedType}
            onBack={() => setCurrentStep(1)}
            onContinue={() => setCurrentStep(3)}
            onDateChange={setSelectedDate}
            onTimeChange={setSelectedTime}
            onTypeChange={setSelectedType}
          />
        )}

        {currentStep === 3 && selectedProviderId && (
          <BookingConfirmationStep
            selectedProviderId={selectedProviderId}
            selectedDate={selectedDate}
            selectedTime={selectedTime}
            selectedType={selectedType}
            isBooking={bookAppointmentMutation.isPending}
            onBack={() => setCurrentStep(2)}
            onModify={() => setCurrentStep(2)}
            onConfirm={handleBookAppointment}
          />
        )}
      </div>

      {bookedAppointment && (
        <AppointmentConfirmationModal
          open={showConfirmationModal}
          onOpenChange={setShowConfirmationModal}
          appointmentDetails={{
            providerName: bookedAppointment.providerName,
            businessName: bookedAppointment.businessName,
            appointmentDate: format(new Date(bookedAppointment.date), "EEEE, MMMM d, yyyy"),
            appointmentTime: bookedAppointment.time,
            userEmail: bookedAppointment.customerEmail,
          }}
        />
      )}

      {/* SHOW EXISTING APPOINTMENTS FOR THE CURRENT USER */}
      {appointments.length > 0 && (
        <div className="mb-8 max-w-7xl mx-auto px-6 py-8">
          <h2 className="text-xl font-semibold mb-4">Your Upcoming Appointments</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {appointments.map((appointment) => (
              <div key={appointment.id} className="bg-card border rounded-lg p-4 shadow-sm">
                <div className="flex items-center gap-3 mb-3">
                  <div className="size-10 bg-primary/10 rounded-full flex items-center justify-center">
                    <img
                      src={appointment.providerImageUrl}
                      alt={appointment.providerName}
                      className="size-10 rounded-full"
                    />
                  </div>
                  <div>
                    <p className="font-medium text-sm">{appointment.providerName}</p>
                    {appointment.businessName && (
                      <p className="text-xs text-muted-foreground">{appointment.businessName}</p>
                    )}
                    <p className="text-muted-foreground text-xs">{appointment.reason}</p>
                  </div>
                </div>
                <div className="space-y-1 text-sm">
                  <p className="text-muted-foreground">
                    📅 {format(new Date(appointment.date), "MMM d, yyyy")}
                  </p>
                  <p className="text-muted-foreground">🕐 {appointment.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

