import { EventWizard } from "@/components/EventWizard";
export default async function EditEvent({ params }: { params: Promise<{ id: string }> }) { return <EventWizard eventId={(await params).id} afterPath="/organizer" />; }
