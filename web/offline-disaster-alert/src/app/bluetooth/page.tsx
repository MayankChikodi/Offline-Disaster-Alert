import Image from "next/image";

export default function Home() {
  return (
    <div className="flex justify-center border border-blue-500 border-4 w-full h-10">
        <div >
            <ul className="flex gap-4 text-white font-bold">
                <li>home</li>
                <li>bluetooth</li>
                <li>about us</li>
            </ul>
        </div>
    </div>
    
  );
}
