import { EventWizard } from "@/components/EventWizard";
export default async function AdminEditEvent({ params }: { params: Promise<{ id: string }> }) { return <EventWizard eventId={(await params).id} afterPath="/admin" admin />; }
