"use client";

import Image from "next/image";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";

const TableSearch = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [searchValue, setSearchValue] = useState(searchParams.get("search") || "");

  // Debounce manual para no saturar la URL con cada tecla
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      const params = new URLSearchParams(searchParams);
      
      if (searchValue) {
        params.set("search", searchValue);
      } else {
        params.delete("search");
      }
      
      // Reseteamos a la página 1 cuando se busca
      params.set("page", "1");

      router.push(`${pathname}?${params.toString()}`);
    }, 500); // Espera 500ms después de dejar de escribir

    return () => clearTimeout(delayDebounceFn);
  }, [searchValue, router, pathname, searchParams]);

  return (
    <div className="w-full md:w-auto flex items-center gap-2 text-xs rounded-full ring-[1.5px] ring-gray-300 px-2">
      <Image src="/search.png" alt="" width={14} height={14} />
      <input
        type="text"
        placeholder="Buscar..."
        className="w-[200px] p-2 bg-transparent outline-none"
        value={searchValue}
        onChange={(e) => setSearchValue(e.target.value)}
      />
    </div>
  );
};

export default TableSearch;