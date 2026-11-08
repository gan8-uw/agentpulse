// Local vector illustrations keep the catalog independent of image services.
export function ProductArt({ id }: { id: string }) {
  return (
    <svg
      viewBox="0 0 320 260"
      fill="none"
      aria-hidden="true"
      className={`product-art art-${id}`}
    >
      <ellipse cx="160" cy="224" rx="82" ry="9" fill="#203D32" opacity=".08" />
      <g
        stroke="#263E34"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {id === "daypack-20" && (
          <>
            <path d="M137 56V45q23-18 46 0v11" strokeWidth="8" />
            <path
              d="M102 90q-22 32-14 101M218 90q22 32 14 101"
              strokeWidth="12"
            />
            <rect
              x="99"
              y="54"
              width="122"
              height="163"
              rx="38"
              fill="#50735B"
            />
            <path d="M103 103h114M113 100q47-20 94 0" />
            <rect
              x="114"
              y="136"
              width="92"
              height="64"
              rx="15"
              fill="#3C5C47"
            />
            <path d="M124 151h72" stroke="#C7CBB0" />
            <path d="m151 116 9-13 9 13Z" fill="#E8C073" stroke="none" />
            <path
              d="M105 176H88v27q0 9 17 9M215 176h17v27q0 9-17 9"
              fill="#698068"
            />
          </>
        )}
        {id === "trail-runner" && (
          <>
            <path
              d="m65 153 16-59 29 22 44 2 40 39 59 20q18 7 16 25H62q-11-21 3-49Z"
              fill="#6D7E61"
            />
            <path
              d="m70 151 44-17 43 9 28 28-35 11-39-24-45 10"
              fill="#B7BC99"
            />
            <path
              d="m139 126 33 0m-22 9 32 0m-21 10 32 0"
              stroke="#F7ECD5"
              strokeWidth="5"
            />
            <path d="M59 195q80 14 211 3l-2 17H61Z" fill="#E1D5BB" />
            <path
              d="M67 216h194m-175 0v5m23-5v5m23-5v5m23-5v5m23-5v5m23-5v5m23-5v5m23-5v5"
              strokeWidth="5"
            />
          </>
        )}
        {id === "bottle-750" && (
          <>
            <path d="M141 47V36q19-14 38 0v11" strokeWidth="7" />
            <rect x="134" y="45" width="52" height="26" rx="7" fill="#48564A" />
            <path
              d="M134 70q-14 14-14 26v105q0 16 17 16h46q17 0 17-16V96q0-12-14-26Z"
              fill="#B96946"
            />
            <path d="M131 100v95" stroke="#D99A72" strokeWidth="6" />
            <path d="m145 154 15-22 15 22Z" stroke="#F3E5CB" />
            <path d="M144 164h32" stroke="#F3E5CB" />
          </>
        )}
        {id === "ridge-shell" && (
          <>
            <path
              d="m129 66 8-21h46l8 21 31 17 44 91-30 16-28-48 8 77H104l8-77-28 48-30-16 44-91Z"
              fill="#C49A42"
            />
            <path d="m129 66 31 29 31-29-8-21h-46Z" fill="#8C733B" />
            <path d="M160 95v124m-39-73-6 29m84-29 6 29" />
            <path d="m177 117 8-12 8 12Z" fill="#F8ECD3" stroke="none" />
            <path d="m59 164 30 15m142 0 30-15M108 208h104" />
          </>
        )}
        {id === "trek-poles" && (
          <>
            <path d="m126 86 49 129m18-129-49 129" strokeWidth="7" />
            <path
              d="m108 51 17 37m86-37-17 37"
              stroke="#AF8655"
              strokeWidth="17"
            />
            <path d="M113 51q-28-3-14 23l18 15m89-38q28-3 14 23l-18 15" />
            <path
              d="m148 140 7 19m18-19-7 19"
              stroke="#C49A42"
              strokeWidth="9"
            />
            <path d="m161 204 22-8m-44 0 22 8" strokeWidth="5" />
          </>
        )}
        {id === "trail-cap" && (
          <>
            <path d="M87 164q-5-85 69-85 67 0 72 77l-40 22Z" fill="#B8B391" />
            <path d="M128 86q-20 35-12 78m65-79q25 38 21 77" />
            <path d="M87 164q85-24 141-8l41 28q-78 43-187 5Z" fill="#49664E" />
            <path d="m145 132 14-20 14 20Z" fill="#49664E" />
            <path d="M150 77h13" strokeWidth="6" />
          </>
        )}
        {id === "camp-mug" && (
          <>
            <path d="M212 112h19q32 0 25 37-4 24-43 24" strokeWidth="12" />
            <path d="M96 102h119v94q0 23-59 23-60 0-60-23Z" fill="#E8DFC6" />
            <ellipse cx="156" cy="102" rx="60" ry="14" fill="#465F4B" />
            <ellipse
              cx="156"
              cy="103"
              rx="50"
              ry="8"
              fill="#888C70"
              stroke="none"
            />
            <path d="m129 171 24-33 29 33Z" fill="#50735B" />
            <path d="m146 148 7-10 9 10" stroke="#E8DFC6" />
          </>
        )}
        {id === "merino-socks" && (
          <>
            <path
              d="M157 58h54v113l-50 39q-24 13-37-5t10-35l23-19Z"
              fill="#A4AC95"
            />
            <path
              d="M117 53h54v113l-50 39q-24 13-37-5t10-35l23-19Z"
              fill="#C3C5AF"
            />
            <path
              d="M119 68h50m-50 10h50m-50 10h50"
              stroke="#6D7E61"
              strokeWidth="6"
            />
            <path
              d="M118 147q19 8 22 40l-19 18q-24 13-37-5t10-35Z"
              fill="#6D7E61"
            />
            <path d="m159 173 12-7v-24q-18 0-23 13" fill="#6D7E61" />
          </>
        )}
      </g>
    </svg>
  );
}
