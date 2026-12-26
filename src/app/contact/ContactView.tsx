import StudioJourney from "@/components/StudioJourney";
import StudioMap from "@/components/StudioMap";

export default function ContactView() {
  return (
    <>
      <StudioJourney />
      <div className="mx-auto max-w-[1700px] px-6 pb-32 md:px-12">
        <StudioMap />
      </div>
    </>
  );
}
