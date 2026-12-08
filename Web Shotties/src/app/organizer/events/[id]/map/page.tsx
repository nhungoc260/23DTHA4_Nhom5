import { ZoneStudio } from "@/components/ZoneStudio";
export default async function ZoneMapPage({ params }: { params: Promise<{ id: string }> }) { return <ZoneStudio eventId={(await params).id} backPath="/organizer" />; }
