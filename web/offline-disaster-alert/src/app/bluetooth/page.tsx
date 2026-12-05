
"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import {
    Bluetooth,
    Radio,
    ArrowUpRight,
    ArrowRight,
    MapPin,
    Plus,
    Minus,
    Maximize,
    Minimize,
    RotateCcw,
    Smartphone,
    Paperclip,
    Navigation,
    X
} from "lucide-react";

gsap.registerPlugin(ScrollTrigger);


const DEVICES = [
    { id: 1, name: "Device 1", location: "Village A", x: 28.2, y: 39.5 },
    { id: 2, name: "Device 2", location: "Village A", x: 36.7, y: 47 },
    { id: 3, name: "Device 3", location: "Village A", x: 44.2, y: 40 },
    { id: 4, name: "Device 4", location: "Village B", x: 42.5, y: 69 },
    { id: 5, name: "Device 5", location: "Rescue Office", x: 86.3, y: 76 }
];


export default function Home() {

    const pageRef = useRef(null);
    const navRef = useRef(null);
    const mapRef = useRef(null);
    const viewportRef = useRef(null);
    const terrainRef = useRef(null);
    const panelRef = useRef(null);
    const chatRef = useRef(null);
    const fileRef = useRef(null);
    const timerRef = useRef(null);
    const zoomLabelRef = useRef(null);

    const camera = useRef({
        x: 0,
        y: 0,
        scale: 1
    });

    const targetCamera = useRef({
        x: 0,
        y: 0,
        scale: 1
    });

    const pointers = useRef(new Map());
    const gesture = useRef(null);

    const [advertising, setAdvertising] = useState(false);
    const [scanning, setScanning] = useState(false);
    const [devices, setDevices] = useState([]);
    const [connected, setConnected] = useState([]);
    const [selected, setSelected] = useState(null);
    const [peer, setPeer] = useState(null);
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState([]);
    const [fullscreen, setFullscreen] = useState(false);


    // ==========================================
    // PAGE ANIMATIONS
    // ==========================================

    useEffect(() => {

        const ctx = gsap.context(() => {

            gsap.timeline({
                defaults: { ease: "expo.out" }
            })

                .from(".navigation", {
                    y: -30,
                    opacity: 0,
                    duration: 1.2
                })

                .from(".intro-label", {
                    opacity: 0,
                    y: 15,
                    duration: 0.8
                }, "-=0.8")

                .from(".heading-letter", {
                    yPercent: 120,
                    rotation: 6,
                    duration: 1.3,
                    stagger: 0.045
                }, "-=0.6")

                .from(".intro-description", {
                    opacity: 0,
                    y: 20,
                    duration: 1
                }, "-=0.8");

            gsap.utils.toArray(".reveal").forEach(el => {

                gsap.from(el, {
                    opacity: 0,
                    y: 30,
                    duration: 1.25,
                    ease: "expo.out",
                    scrollTrigger: {
                        trigger: el,
                        start: "top 94%",
                        once: true
                    }
                });

            });

            gsap.utils.toArray(".section-line").forEach(el => {

                gsap.from(el, {
                    scaleX: 0,
                    transformOrigin: "left center",
                    duration: 1.5,
                    ease: "expo.inOut",
                    scrollTrigger: {
                        trigger: el,
                        start: "top 95%",
                        once: true
                    }
                });

            });

            gsap.utils.toArray(".section-title").forEach(el => {

                gsap.from(el, {
                    yPercent: 110,
                    duration: 1.3,
                    ease: "expo.out",
                    scrollTrigger: {
                        trigger: el.parentElement,
                        start: "top 94%",
                        once: true
                    }
                });

            });

        }, pageRef);

        return () => {
            ctx.revert();
            clearTimeout(timerRef.current);
        };

    }, []);


    // ==========================================
    // ELASTIC NAVIGATION BAR
    // ==========================================

    useEffect(() => {

        const nav = navRef.current;

        if (!nav) return;

        const base = nav.querySelector(".original-border");
        const border = nav.querySelector(".elastic-border");
        const indicator = nav.querySelector(".indicator");

        const items = [
            ...nav.querySelectorAll(".nav-item")
        ];

        const length = base.getTotalLength();

        const points = Array.from(
            { length: 140 },
            (_, i) => {

                const p = base.getPointAtLength(
                    i / 140 * length
                );

                const dx =
                    Math.max(38, Math.min(322, p.x)) - p.x;

                const dy = 38 - p.y;

                const n = Math.hypot(dx, dy) || 1;

                return {
                    x: p.x,
                    y: p.y,
                    nx: dx / n,
                    ny: dy / n,
                    displacement: 0,
                    velocity: 0
                };

            }
        );

        const cursor = {
            x: 180,
            y: 38
        };

        let active = false;

        const moveX = gsap.quickTo(cursor, "x", {
            duration: 0.25,
            ease: "power3.out"
        });

        const moveY = gsap.quickTo(cursor, "y", {
            duration: 0.25,
            ease: "power3.out"
        });

        const move = e => {

            const rect = nav.getBoundingClientRect();

            moveX(
                (e.clientX - rect.left) / rect.width * 360
            );

            moveY(
                (e.clientY - rect.top) / rect.height * 76
            );

            active = true;

        };

        const leave = () => {

            active = false;

            gsap.to(indicator, {
                opacity: 0,
                scaleX: 0.85,
                duration: 0.45,
                ease: "expo.out",
                overwrite: true
            });

            gsap.to(items, {
                color: "#ffffff",
                duration: 0.3,
                overwrite: true
            });

        };

        const listeners = items.map(item => {

            const enter = () => {

                gsap.to(items, {
                    color: "#ffffff",
                    duration: 0.3,
                    overwrite: true
                });

                gsap.to(indicator, {
                    x: item.offsetLeft,
                    width: item.offsetWidth,
                    opacity: 1,
                    scaleX: 1,
                    duration: 0.85,
                    ease: "elastic.out(1, 0.65)",
                    overwrite: true
                });

                gsap.to(item, {
                    color: "#111511",
                    duration: 0.3,
                    overwrite: true
                });

            };

            item.addEventListener("pointerenter", enter);
            item.addEventListener("focusin", enter);

            return { item, enter };

        });

        const tick = () => {

            const dt = Math.min(
                gsap.ticker.deltaRatio(60),
                2
            );

            const shape = points.map(p => {

                const distance = Math.hypot(
                    p.x - cursor.x,
                    p.y - cursor.y
                );

                const force = active
                    ? 25 * Math.exp(
                        -(distance * distance) / (55 * 55)
                    )
                    : 0;

                p.velocity +=
                    (force - p.displacement) * 0.075 * dt;

                p.velocity *= Math.pow(0.82, dt);

                p.displacement += p.velocity * dt;

                return {
                    x: p.x + p.nx * p.displacement,
                    y: p.y + p.ny * p.displacement
                };

            });

            const first = shape[0];
            const last = shape[shape.length - 1];

            let d = `M
                ${(first.x + last.x) / 2}
                ${(first.y + last.y) / 2}`;

            shape.forEach((p, i) => {

                const next =
                    shape[(i + 1) % shape.length];

                d += ` Q
                    ${p.x} ${p.y}
                    ${(p.x + next.x) / 2}
                    ${(p.y + next.y) / 2}`;

            });

            border.setAttribute("d", d + " Z");

        };

        nav.addEventListener("pointermove", move);
        nav.addEventListener("pointerleave", leave);
        nav.addEventListener("focusout", leave);

        gsap.ticker.add(tick);

        return () => {

            gsap.ticker.remove(tick);

            nav.removeEventListener("pointermove", move);
            nav.removeEventListener("pointerleave", leave);
            nav.removeEventListener("focusout", leave);

            listeners.forEach(({ item, enter }) => {

                item.removeEventListener(
                    "pointerenter", enter
                );

                item.removeEventListener(
                    "focusin", enter
                );

            });

            gsap.killTweensOf([
                cursor,
                indicator,
                ...items
            ]);

        };

    }, []);


    // ==========================================
    // INTERACTIVE MAP CAMERA
    // ==========================================

    const renderCamera = () => {

        if (!terrainRef.current) return;

        const c = camera.current;

        gsap.set(terrainRef.current, {
            x: c.x,
            y: c.y,
            scale: c.scale,
            transformOrigin: "0 0",
            force3D: true
        });

        if (zoomLabelRef.current) {

            zoomLabelRef.current.textContent =
                `${Math.round(c.scale * 100)}%`;

        }

    };


    const constrain = (x, y, scale) => {

        const viewport = viewportRef.current;

        if (!viewport) return { x, y };

        const w = viewport.clientWidth;
        const h = viewport.clientHeight;

        return {
            x: gsap.utils.clamp(
                w - w * scale, 0, x
            ),
            y: gsap.utils.clamp(
                h - h * scale, 0, y
            )
        };

    };


    const animateCamera = (
        x,
        y,
        scale,
        duration = 0.65
    ) => {

        scale = gsap.utils.clamp(1, 8, scale);

        const position = constrain(x, y, scale);

        targetCamera.current = {
            ...position,
            scale
        };

        gsap.to(camera.current, {
            x: position.x,
            y: position.y,
            scale,
            duration,
            ease: "power3.out",
            overwrite: true,
            onUpdate: renderCamera
        });

    };


    const zoomAt = (
        factor,
        px,
        py,
        duration = 0.45
    ) => {

        const c = targetCamera.current;

        const scale = gsap.utils.clamp(
            1, 8, c.scale * factor
        );

        const ratio = scale / c.scale;

        animateCamera(
            px - (px - c.x) * ratio,
            py - (py - c.y) * ratio,
            scale,
            duration
        );

    };


    const zoomCenter = factor => {

        const viewport = viewportRef.current;

        if (!viewport) return;

        zoomAt(
            factor,
            viewport.clientWidth / 2,
            viewport.clientHeight / 2
        );

    };


    const resetMap = () => {

        setSelected(null);

        animateCamera(0, 0, 1, 1.1);

    };


    // MOUSE WHEEL ZOOM

    useEffect(() => {

        const viewport = viewportRef.current;

        if (!viewport) return;

        const wheel = e => {

            e.preventDefault();

            const rect =
                viewport.getBoundingClientRect();

            const delta = e.deltaMode === 1
                ? e.deltaY * 16
                : e.deltaY;

            zoomAt(
                Math.exp(-delta * 0.0018),
                e.clientX - rect.left,
                e.clientY - rect.top,
                0.35
            );

        };

        viewport.addEventListener("wheel", wheel, {
            passive: false
        });

        const observer = new ResizeObserver(() => {

            gsap.killTweensOf(camera.current);

            const c = camera.current;

            Object.assign(
                c,
                constrain(c.x, c.y, c.scale)
            );

            targetCamera.current = { ...c };

            renderCamera();

        });

        observer.observe(viewport);

        return () => {

            viewport.removeEventListener("wheel", wheel);

            observer.disconnect();

            gsap.killTweensOf(camera.current);

        };

    }, []);


    // ==========================================
    // MAP DRAGGING AND PINCH ZOOM
    // ==========================================

    const distance = (a, b) =>
        Math.hypot(a.x - b.x, a.y - b.y);


    const startGesture = () => {

        const points = [...pointers.current.values()];

        const c = camera.current;

        if (!points.length) {

            gesture.current = null;
            return;

        }

        if (points.length === 1) {

            gesture.current = {
                type: "pan",
                x: points[0].x,
                y: points[0].y,
                cameraX: c.x,
                cameraY: c.y
            };

        } else {

            const [a, b] = points;

            const rect =
                viewportRef.current.getBoundingClientRect();

            const cx = (a.x + b.x) / 2 - rect.left;
            const cy = (a.y + b.y) / 2 - rect.top;

            gesture.current = {
                type: "pinch",
                distance: distance(a, b),
                scale: c.scale,
                worldX: (cx - c.x) / c.scale,
                worldY: (cy - c.y) / c.scale
            };

        }

    };


    const pointerDown = e => {

        if (
            e.pointerType === "mouse" &&
            e.button !== 0
        ) return;

        gsap.killTweensOf(camera.current);

        targetCamera.current = {
            ...camera.current
        };

        pointers.current.set(e.pointerId, {
            x: e.clientX,
            y: e.clientY
        });

        e.currentTarget.setPointerCapture(e.pointerId);

        e.currentTarget.style.cursor = "grabbing";

        startGesture();

    };


    const pointerMove = e => {

        if (!pointers.current.has(e.pointerId)) return;

        pointers.current.set(e.pointerId, {
            x: e.clientX,
            y: e.clientY
        });

        const g = gesture.current;
        const c = camera.current;

        if (!g) return;

        if (g.type === "pan") {

            const position = constrain(
                g.cameraX + e.clientX - g.x,
                g.cameraY + e.clientY - g.y,
                c.scale
            );

            Object.assign(c, position);

        } else {

            const points = [...pointers.current.values()];

            if (points.length < 2) return;

            const [a, b] = points;

            const rect =
                viewportRef.current.getBoundingClientRect();

            const scale = gsap.utils.clamp(
                1,
                8,
                g.scale * distance(a, b) /
                Math.max(g.distance, 1)
            );

            const cx = (a.x + b.x) / 2 - rect.left;
            const cy = (a.y + b.y) / 2 - rect.top;

            Object.assign(
                c,
                constrain(
                    cx - g.worldX * scale,
                    cy - g.worldY * scale,
                    scale
                ),
                { scale }
            );

        }

        targetCamera.current = { ...c };

        renderCamera();

    };


    const pointerUp = e => {

        pointers.current.delete(e.pointerId);

        if (
            e.currentTarget.hasPointerCapture(e.pointerId)
        ) {

            e.currentTarget.releasePointerCapture(
                e.pointerId
            );

        }

        e.currentTarget.style.cursor =
            pointers.current.size ? "grabbing" : "grab";

        startGesture();

    };


    // ==========================================
    // DEVICE CAMERA FOCUS
    // ==========================================

    const focusDevice = device => {

        const viewport = viewportRef.current;

        if (!viewport) return;

        const w = viewport.clientWidth;
        const h = viewport.clientHeight;

        const scale = 2.8;

        setSelected(device);

        animateCamera(
            w / 2 - w * device.x / 100 * scale,
            h / 2 - h * device.y / 100 * scale,
            scale,
            1.3
        );

    };


    useEffect(() => {

        if (!selected || !panelRef.current) return;

        const tween = gsap.fromTo(
            panelRef.current,
            {
                opacity: 0,
                y: 20,
                scale: 0.96
            },
            {
                opacity: 1,
                y: 0,
                scale: 1,
                duration: 0.65,
                ease: "expo.out"
            }
        );

        return () => tween.kill();

    }, [selected]);


    // ==========================================
    // FULLSCREEN MAP
    // ==========================================

    useEffect(() => {

        const update = () => {

            setFullscreen(
                document.fullscreenElement === mapRef.current
            );

        };

        document.addEventListener(
            "fullscreenchange", update
        );

        return () => {

            document.removeEventListener(
                "fullscreenchange", update
            );

        };

    }, []);


    const toggleFullscreen = async () => {

        try {

            if (document.fullscreenElement) {

                await document.exitFullscreen();

            } else if (mapRef.current?.requestFullscreen) {

                await mapRef.current.requestFullscreen();

            } else {

                setFullscreen(v => !v);

            }

        } catch {

            setFullscreen(v => !v);

        }

    };


    // ==========================================
    // MAGNETIC BUTTONS
    // ==========================================

    const magnetic = {

        onPointerMove: e => {

            const el = e.currentTarget;

            if (el.disabled) return;

            const rect = el.getBoundingClientRect();

            gsap.to(el, {
                x: (
                    e.clientX - rect.left - rect.width / 2
                ) * 0.12,

                y: (
                    e.clientY - rect.top - rect.height / 2
                ) * 0.18,

                duration: 0.5,
                ease: "power3.out",
                overwrite: "auto"
            });

        },

        onPointerLeave: e => {

            gsap.to(e.currentTarget, {
                x: 0,
                y: 0,
                scale: 1,
                duration: 0.9,
                ease: "elastic.out(1, 0.5)",
                overwrite: true
            });

        },

        onPointerDown: e => {

            gsap.to(e.currentTarget, {
                scale: 0.94,
                duration: 0.2,
                ease: "power3.out"
            });

        },

        onPointerUp: e => {

            gsap.to(e.currentTarget, {
                scale: 1,
                duration: 0.6,
                ease: "elastic.out(1, 0.5)"
            });

        },

        onPointerCancel: e => {

            gsap.to(e.currentTarget, {
                x: 0,
                y: 0,
                scale: 1,
                duration: 0.4
            });

        }

    };


    // ==========================================
    // BLUETOOTH SIMULATION
    // ==========================================

    const discover = () => {

        if (scanning) return;

        setScanning(true);

        timerRef.current = setTimeout(() => {

            setDevices(DEVICES);

            setScanning(false);

        }, 2200);

    };


    const isConnected = id =>
        connected.some(d => d.id === id);


    const connect = device => {

        setConnected(prev =>
            prev.some(d => d.id === device.id)
                ? prev
                : [...prev, device]
        );

        setPeer(device);

    };


    const disconnect = device => {

        const remaining = connected.filter(
            d => d.id !== device.id
        );

        setConnected(remaining);

        if (peer?.id === device.id) {

            setPeer(remaining[0] || null);

        }

    };


    const sendMessage = () => {

        if (!peer || !message.trim()) return;

        setMessages(prev => [...prev, {
            id: crypto.randomUUID(),
            peer: peer.id,
            text: message.trim(),
            type: "text",
            time: new Date().toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit"
            })
        }]);

        setMessage("");

    };


    const attachFile = e => {

        const file = e.target.files?.[0];

        if (!file || !peer) return;

        setMessages(prev => [...prev, {
            id: crypto.randomUUID(),
            peer: peer.id,
            text: file.name,
            type: "file",
            size: `${(file.size / 1024).toFixed(1)} KB`,
            time: new Date().toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit"
            })
        }]);

        e.target.value = "";

    };


    // ==========================================
    // DEVICE AND MESSAGE ANIMATIONS
    // ==========================================

    useEffect(() => {

        const ctx = gsap.context(() => {

            gsap.fromTo(".device-row", {
                opacity: 0,
                x: -15
            }, {
                opacity: 1,
                x: 0,
                duration: 0.7,
                stagger: 0.08,
                ease: "expo.out"
            });

        }, pageRef);

        ScrollTrigger.refresh();

        return () => ctx.revert();

    }, [devices]);


    useEffect(() => {

        const chat = chatRef.current;

        if (!chat) return;

        const ctx = gsap.context(() => {

            const bubbles =
                chat.querySelectorAll(".message-bubble");

            const last = bubbles[bubbles.length - 1];

            if (last) {

                gsap.fromTo(last, {
                    opacity: 0,
                    y: 15,
                    scale: 0.95
                }, {
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    duration: 0.6,
                    ease: "expo.out"
                });

            }

            gsap.to(chat, {
                scrollTop: chat.scrollHeight,
                duration: 0.6,
                ease: "power3.out"
            });

        }, pageRef);

        return () => ctx.revert();

    }, [messages, peer]);


    useEffect(() => {

        const ctx = gsap.context(() => {

            gsap.to(".advertise-knob", {
                x: advertising ? 24 : 0,
                backgroundColor: advertising
                    ? "#c9d9bc"
                    : "#879281",
                duration: 0.7,
                ease: "elastic.out(1, 0.55)",
                overwrite: true
            });

        }, pageRef);

        return () => ctx.revert();

    }, [advertising]);


    const controlClass =
        "flex items-center justify-center " +
        "w-11 h-11 rounded-xl border border-white/20 " +
        "bg-[#111711]/90 backdrop-blur-xl " +
        "cursor-pointer hover:bg-[#344334] " +
        "transition-colors duration-300";


    const panelClass =
        "border border-white/20 rounded-[26px] " +
        "bg-transparent overflow-hidden";


    // ==========================================
    // USER INTERFACE
    // ==========================================

    return (

        <div
            ref={pageRef}
            className="relative min-h-screen w-full
                       bg-[#111511] text-[#edf0e9]
                       selection:bg-[#c9d9bc]
                       selection:text-black"
        >

            {/* NAVIGATION BAR */}

            <div className="navigation relative z-50
                            flex justify-center py-7">

                <nav
                    ref={navRef}
                    className="relative rounded-full
                               px-4 py-4 bg-transparent
                               select-none"
                >

                    <svg
                        viewBox="0 0 360 76"
                        preserveAspectRatio="none"
                        className="absolute inset-0
                                   w-full h-full
                                   pointer-events-none
                                   overflow-visible"
                        aria-hidden="true"
                    >

                        <path
                            className="original-border"
                            d="M38 1 H322
                               A37 37 0 0 1 322 75
                               H38
                               A37 37 0 0 1 38 1 Z"
                            fill="none"
                            stroke="none"
                        />

                        <path
                            className="elastic-border"
                            d="M38 1 H322
                               A37 37 0 0 1 322 75
                               H38
                               A37 37 0 0 1 38 1 Z"
                            fill="none"
                            stroke="white"
                            strokeWidth="1.3"
                            strokeOpacity="0.85"
                            vectorEffect="non-scaling-stroke"
                        />

                    </svg>

                    <ul className="relative flex
                                   items-center gap-2">

                        <li
                            aria-hidden="true"
                            className="indicator absolute
                                       left-0 top-0 h-full
                                       rounded-full bg-[#edf0e9]
                                       opacity-0 pointer-events-none"
                        />

                        {/* {["Home", "Bluetooth", "About Us"]
                            .map(item => (

                            <li
                                key={item}
                                className="nav-item relative z-10"
                                style={{ color: "#ffffff" }}
                                
                            >

                                <button
                                    {...magnetic}
                                    className="px-4 sm:px-8 py-3
                                               text-sm font-medium
                                               rounded-full
                                               cursor-pointer
                                               whitespace-nowrap"
                                >

                                    {item}

                                </button>

                            </li>

                        ))
                        } */}
                        {[
    { name: "Home", href: "/" },
    { name: "Bluetooth", href: "/bluetooth" },
    { name: "About Us", href: "/aboutUs" }
].map(item => (

    <li
        key={item.name}
        className="nav-item relative z-10"
        style={{ color: "#ffffff" }}
    >

        <a
            href={item.href}
            {...magnetic}
            className="px-4 sm:px-8 py-3
                       text-sm font-medium
                       rounded-full
                       cursor-pointer
                       whitespace-nowrap"
        >
            {item.name}
        </a>

    </li>

))}

                    </ul>

                </nav>

            </div>


            <main className="max-w-[1440px]
                             mx-auto px-5
                             md:px-12 lg:px-20">


                {/* PAGE INTRODUCTION */}

                <header className="pt-12 md:pt-20 pb-12">

                    <div className="intro-label flex
                                    justify-between
                                    text-[11px] font-mono
                                    tracking-wider
                                    text-[#9ba496]">

                        <span>creAIte / Connectivity</span>

                        <span>REGION R — 01</span>

                    </div>

                    <div className="section-line
                                    h-px bg-white/20
                                    mt-5 mb-10"/>

                    <div className="overflow-hidden">

                        <h1
                            aria-label="Bluetooth"
                            className="text-[clamp(3.4rem,11vw,9rem)]
                                       leading-[1.05]
                                       tracking-[-0.075em]"
                        >

                            {"Bluetooth".split("").map(
                                (letter, i) => (

                                <span
                                    key={i}
                                    aria-hidden="true"
                                    className="heading-letter
                                               inline-block"
                                >

                                    {letter}

                                </span>

                            ))}

                        </h1>

                    </div>

                    <div className="intro-description
                                    flex justify-between
                                    items-end mt-5 gap-5">

                        <p className="max-w-[420px]
                                      text-sm md:text-base
                                      leading-relaxed
                                      text-[#a4ada0]">

                            Local communication for communities
                            when conventional networks
                            become unavailable.

                        </p>

                        <Bluetooth
                            size={40}
                            strokeWidth={1}
                            className="text-[#c9d9bc]"
                        />

                    </div>

                </header>


                {/* ==================================
                    NETWORK SECTION
                ================================== */}

                <section className="pt-8 pb-24">

                    <div className="section-line
                                    h-px bg-white/20 mb-7"/>

                    <div className="flex justify-between
                                    items-center text-xs
                                    font-mono text-[#9ba496]">

                        <span>01 / NETWORK</span>

                        <span className="flex items-center gap-2">

                            <span className={`w-1.5 h-1.5
                                rounded-full
                                ${advertising || connected.length
                                    ? "bg-[#c9d9bc]"
                                    : "bg-[#697466]"}`}
                            />

                            {scanning
                                ? "DISCOVERING"
                                : connected.length
                                    ? "CONNECTED"
                                    : advertising
                                        ? "ADVERTISING"
                                        : "STANDBY"}

                        </span>

                    </div>


                    {/* INTERACTIVE REGION R MAP */}

                    <div className="reveal mt-8">

                        <div
                            ref={mapRef}
                            className={`relative flex flex-col
                                border border-white/20
                                bg-[#111511]
                                overflow-hidden
                                ${fullscreen
                                    ? "fixed inset-0 z-[9999]"
                                    : "rounded-[28px]"}`}
                        >

                            {/* MAP HEADER */}

                            <div className="flex
                                            items-center
                                            justify-between
                                            gap-4 px-6 py-5
                                            border-b
                                            border-white/15">

                                <div className="flex
                                                items-center
                                                gap-4">

                                    <MapPin
                                        size={24}
                                        strokeWidth={1.3}
                                        className="text-[#c9d9bc]"
                                    />

                                    <div>

                                        <h2 className="text-lg
                                                       tracking-tight">

                                            Regional overview

                                        </h2>

                                        <p className="text-xs
                                                      text-white/45
                                                      mt-1">

                                            Satellite terrain / Region R

                                        </p>

                                    </div>

                                </div>

                                <div className="hidden sm:flex
                                                items-center
                                                gap-2 text-xs
                                                text-white/45">

                                    <span className="w-1.5 h-1.5
                                                     rounded-full
                                                     bg-[#c9d9bc]"/>

                                    Simulation mode

                                </div>

                            </div>


                            {/* MAP VIEWPORT */}

                            <div className={`relative
                                bg-[#1b291e]
                                ${fullscreen
                                    ? "flex-1 min-h-0 flex items-center justify-center"
                                    : ""}`}
                            >

                                <div
                                    ref={viewportRef}

                                    onPointerDown={pointerDown}
                                    onPointerMove={pointerMove}
                                    onPointerUp={pointerUp}
                                    onPointerCancel={pointerUp}
                                    onLostPointerCapture={pointerUp}

                                    onDoubleClick={e => {

                                        const rect =
                                            e.currentTarget
                                            .getBoundingClientRect();

                                        zoomAt(
                                            1.7,
                                            e.clientX - rect.left,
                                            e.clientY - rect.top,
                                            0.8
                                        );

                                    }}

                                    className="relative w-full
                                               aspect-video
                                               overflow-hidden
                                               cursor-grab
                                               select-none"

                                    style={{
                                        touchAction: "none",
                                        maxHeight: fullscreen
                                            ? "100%"
                                            : undefined,
                                        maxWidth: fullscreen
                                            ? "calc((100dvh - 210px) * 16 / 9)"
                                            : undefined
                                    }}
                                >

                                    <div
                                        ref={terrainRef}
                                        className="absolute inset-0
                                                   will-change-transform"
                                    >

                                        <img
                                            src="/region-r.png"
                                            alt="Satellite-style map of fictional Region R, with mountains, Village A, Village B and a rescue office."
                                            draggable={false}
                                            className="absolute
                                                       inset-0
                                                       w-full h-full
                                                       object-fill
                                                       pointer-events-none"
                                        />


                                        {/* DEVICE HOTSPOTS */}

                                        {DEVICES.map(device => (

                                            <button
                                                key={device.id}

                                                aria-label={
                                                    `Inspect ${device.name}`
                                                }

                                                onPointerDown={e =>
                                                    e.stopPropagation()
                                                }

                                                onDoubleClick={e =>
                                                    e.stopPropagation()
                                                }

                                                onClick={() =>
                                                    focusDevice(device)
                                                }

                                                className="group
                                                           absolute z-10
                                                           cursor-pointer
                                                           rounded-full
                                                           focus-visible:outline
                                                           focus-visible:outline-white"

                                                style={{
                                                    left: `${device.x}%`,
                                                    top: `${device.y}%`,
                                                    width: "3.5%",
                                                    height: "7%",
                                                    transform:
                                                        "translate(-50%, -50%)"
                                                }}
                                            >

                                                <span className="absolute
                                                    inset-0 rounded-full
                                                    border border-transparent
                                                    group-hover:border-white/70
                                                    group-hover:bg-white/10
                                                    transition-all
                                                    duration-300"
                                                />

                                            </button>

                                        ))}

                                    </div>

                                </div>


                                {/* MAP CONTROLS */}

                                <div className="absolute
                                                right-4 top-1/2
                                                -translate-y-1/2
                                                flex flex-col
                                                gap-2 z-20">

                                    <button
                                        {...magnetic}
                                        onClick={() => zoomCenter(1.5)}
                                        aria-label="Zoom in"
                                        title="Zoom in"
                                        className={controlClass}
                                    >

                                        <Plus size={21} strokeWidth={1.5}/>

                                    </button>

                                    <button
                                        {...magnetic}
                                        onClick={() => zoomCenter(1 / 1.5)}
                                        aria-label="Zoom out"
                                        title="Zoom out"
                                        className={controlClass}
                                    >

                                        <Minus size={21} strokeWidth={1.5}/>

                                    </button>

                                    <div className="h-2"/>

                                    <button
                                        {...magnetic}
                                        onClick={resetMap}
                                        aria-label="Reset map"
                                        title="Reset map"
                                        className={controlClass}
                                    >

                                        <RotateCcw size={18} strokeWidth={1.5}/>

                                    </button>

                                    <button
                                        {...magnetic}
                                        onClick={toggleFullscreen}
                                        aria-label="Toggle fullscreen"
                                        title="Fullscreen"
                                        className={controlClass}
                                    >

                                        {fullscreen
                                            ? <Minimize size={19}/>
                                            : <Maximize size={19}/>}

                                    </button>

                                </div>


                                {/* ZOOM PERCENTAGE */}

                                <div
                                    ref={zoomLabelRef}
                                    className="absolute bottom-4
                                               right-4 rounded-lg
                                               border border-white/15
                                               bg-[#111711]/90
                                               backdrop-blur-xl
                                               px-3 py-2
                                               text-[11px]
                                               font-mono
                                               text-white/70"
                                >

                                    100%

                                </div>


                                {/* DEVICE DETAILS */}

                                {selected && (

                                    <div
                                        ref={panelRef}
                                        className="absolute
                                                   bottom-4 left-4
                                                   z-30 w-[245px]
                                                   max-w-[65%]
                                                   rounded-2xl
                                                   border border-white/25
                                                   bg-[#111711]/95
                                                   backdrop-blur-2xl
                                                   p-5 shadow-2xl"
                                    >

                                        <div className="flex
                                                        justify-between
                                                        items-center
                                                        mb-5">

                                            <Smartphone
                                                size={23}
                                                strokeWidth={1.3}
                                                className="text-[#c9d9bc]"
                                            />

                                            <button
                                                onClick={() =>
                                                    setSelected(null)
                                                }
                                                aria-label="Close details"
                                                className="cursor-pointer
                                                           text-white/50
                                                           hover:text-white"
                                            >

                                                <X size={18}/>

                                            </button>

                                        </div>

                                        <h3 className="text-xl">

                                            {selected.name}

                                        </h3>

                                        <p className="text-xs
                                                      text-white/45
                                                      mt-1">

                                            {selected.location}

                                        </p>

                                        <div className="h-px
                                                        bg-white/15
                                                        my-4"/>

                                        <div className="flex
                                                        justify-between
                                                        text-xs">

                                            <span className="text-white/45">

                                                Connection

                                            </span>

                                            <span className={
                                                isConnected(selected.id)
                                                    ? "text-[#c9d9bc]"
                                                    : "text-white/60"
                                            }>

                                                {isConnected(selected.id)
                                                    ? "Connected"
                                                    : "Disconnected"}

                                            </span>

                                        </div>

                                        <div className="flex
                                                        justify-between
                                                        text-xs mt-3">

                                            <span className="text-white/45">

                                                Protocol

                                            </span>

                                            <span>Bluetooth</span>

                                        </div>

                                        <div className="flex
                                                        justify-between
                                                        text-xs mt-3">

                                            <span className="text-white/45">

                                                Mode

                                            </span>

                                            <span>Simulation</span>

                                        </div>

                                    </div>

                                )}

                            </div>


                            {/* MAP DEVICE SELECTOR */}

                            <div className="grid grid-cols-2
                                            sm:grid-cols-5
                                            border-t
                                            border-white/15">

                                {DEVICES.map(device => (

                                    <button
                                        key={device.id}
                                        onClick={() =>
                                            focusDevice(device)
                                        }

                                        className={`group text-left
                                            px-5 py-5
                                            border-r border-b
                                            border-white/10
                                            cursor-pointer
                                            transition-colors
                                            duration-500
                                            ${selected?.id === device.id
                                                ? "bg-white/[0.07]"
                                                : "hover:bg-white/[0.035]"}`}
                                    >

                                        <div className="flex
                                                        justify-between
                                                        items-center
                                                        gap-2">

                                            <span className="text-sm">

                                                {device.name}

                                            </span>

                                            <Navigation
                                                size={13}
                                                strokeWidth={1.4}
                                                className="text-[#c9d9bc]
                                                           opacity-50
                                                           group-hover:opacity-100
                                                           transition-opacity"
                                            />

                                        </div>

                                        <p className="text-[11px]
                                                      text-white/45
                                                      mt-2">

                                            {device.location}

                                        </p>

                                        <p className={`text-[10px] mt-1
                                            ${isConnected(device.id)
                                                ? "text-[#c9d9bc]"
                                                : "text-white/35"}`}>

                                            {isConnected(device.id)
                                                ? "Connected"
                                                : "Disconnected"}

                                        </p>

                                    </button>

                                ))}

                            </div>


                            {/* MAP FOOTER */}

                            <div className="flex flex-wrap
                                            justify-between
                                            gap-3 px-5 py-3
                                            text-[10px]
                                            font-mono
                                            text-white/35">

                                <span>

                                    Scroll to zoom · Drag to pan

                                </span>

                                <span>

                                    Fictional terrain / Not to scale

                                </span>

                            </div>

                        </div>

                    </div>


                    {/* ADVERTISE AND DISCOVER */}

                    <div className="reveal grid grid-cols-1
                                    md:grid-cols-2
                                    gap-10 md:gap-16
                                    mt-14">

                        <div className="border-t
                                        border-white/20 pt-8">

                            <div className="flex
                                            justify-between
                                            items-center">

                                <h2 className="text-3xl
                                               tracking-[-0.04em]">

                                    Advertise

                                </h2>

                                <Radio
                                    size={25}
                                    strokeWidth={1.2}
                                    className="text-[#c9d9bc]"
                                />

                            </div>

                            <p className="text-sm
                                          text-[#9ba496]
                                          mt-3">

                                Allow nearby devices to discover
                                this device.

                            </p>

                            <div className="flex
                                            justify-between
                                            items-center mt-8">

                                <span className="text-xs
                                                 font-mono
                                                 text-[#a4ada0]">

                                    {advertising
                                        ? "Visibility enabled"
                                        : "Visibility disabled"}

                                </span>

                                <button
                                    {...magnetic}
                                    onClick={() =>
                                        setAdvertising(v => !v)
                                    }
                                    aria-label="Toggle advertising"
                                    aria-pressed={advertising}
                                    className="relative w-[54px]
                                               h-[30px]
                                               rounded-full
                                               border border-white/35
                                               cursor-pointer"
                                >

                                    <span className="advertise-knob
                                                     absolute
                                                     left-[4px]
                                                     top-[4px]
                                                     w-5 h-5
                                                     rounded-full
                                                     bg-[#879281]"/>

                                </button>

                            </div>

                        </div>


                        <div className="border-t
                                        border-white/20 pt-8">

                            <h2 className="text-3xl
                                           tracking-[-0.04em]">

                                Discover

                            </h2>

                            <p className="text-sm
                                          text-[#9ba496]
                                          mt-3">

                                Search for devices in the
                                simulated region.

                            </p>

                            <button
                                {...magnetic}
                                onClick={discover}
                                disabled={scanning}
                                className="mt-7 w-full
                                           flex items-center
                                           justify-between
                                           border border-[#c9d9bc]/60
                                           rounded-full
                                           px-6 py-4
                                           text-sm
                                           text-[#c9d9bc]
                                           hover:bg-[#c9d9bc]
                                           hover:text-[#111511]
                                           transition-colors
                                           duration-500
                                           cursor-pointer
                                           disabled:opacity-40"
                            >

                                {scanning
                                    ? "Discovering devices..."
                                    : "Begin discovery"}

                                <ArrowUpRight
                                    size={20}
                                    strokeWidth={1.4}
                                />

                            </button>

                        </div>

                    </div>


                    {/* NEARBY DEVICES */}

                    <div className="reveal mt-14">

                        <div className="flex
                                        justify-between
                                        items-center mb-5">

                            <h3 className="text-lg">

                                Discovered devices

                            </h3>

                            <span className="text-xs
                                             font-mono
                                             text-[#879281]">

                                {devices.length} DETECTED

                            </span>

                        </div>

                        <div className={panelClass}>

                            {!devices.length && (

                                <div className="py-14
                                                text-center
                                                text-sm
                                                text-[#879281]">

                                    {scanning
                                        ? "Scanning simulated region..."
                                        : "No devices discovered"}

                                </div>

                            )}

                            {devices.map(device => (

                                <div
                                    key={device.id}
                                    className="device-row
                                               flex items-center
                                               gap-4 px-6 py-5
                                               border-b
                                               border-white/15
                                               last:border-b-0"
                                >

                                    <Smartphone
                                        size={24}
                                        strokeWidth={1.2}
                                        className="text-[#a4ada0]"
                                    />

                                    <div className="flex-1 min-w-0">

                                        <p className="text-sm">

                                            {device.name}

                                        </p>

                                        <p className="text-xs
                                                      text-[#879281]
                                                      mt-1">

                                            {device.location}

                                        </p>

                                    </div>

                                    <button
                                        {...magnetic}
                                        onClick={() =>
                                            focusDevice(device)
                                        }
                                        aria-label={
                                            `Locate ${device.name}`
                                        }
                                        className="p-2
                                                   cursor-pointer
                                                   text-[#a4ada0]
                                                   hover:text-white"
                                    >

                                        <MapPin size={18}/>

                                    </button>

                                    <button
                                        {...magnetic}
                                        onClick={() =>
                                            isConnected(device.id)
                                                ? disconnect(device)
                                                : connect(device)
                                        }
                                        className="rounded-full
                                                   border
                                                   border-white/25
                                                   px-5 py-2.5
                                                   text-xs
                                                   cursor-pointer
                                                   hover:bg-[#edf0e9]
                                                   hover:text-black
                                                   transition-colors
                                                   duration-500"
                                    >

                                        {isConnected(device.id)
                                            ? "Disconnect"
                                            : "Connect"}

                                    </button>

                                </div>

                            ))}

                        </div>

                    </div>

                </section>


                {/* ==================================
                    DEVICES SECTION
                ================================== */}

                <section className="pb-24">

                    <div className="section-line
                                    h-px bg-white/20 mb-7"/>

                    <div className="flex justify-between
                                    text-xs font-mono
                                    text-[#9ba496]">

                        <span>02 / DEVICES</span>

                        <span>CONNECTION STATUS</span>

                    </div>

                    <div className="overflow-hidden mt-10">

                        <h2 className="section-title
                                       text-5xl md:text-7xl
                                       tracking-[-0.065em]">

                            Connections

                        </h2>

                    </div>


                    <div className="reveal grid
                                    grid-cols-2
                                    mt-12 mb-12">

                        <div className="border-r
                                        border-white/20
                                        pr-6">

                            <span className="text-xs
                                             font-mono
                                             text-[#879281]">

                                CONNECTED

                            </span>

                            <div className="text-[clamp(4rem,10vw,9rem)]
                                            leading-none mt-4
                                            tracking-[-0.09em]
                                            font-light
                                            tabular-nums
                                            text-[#c9d9bc]">

                                {String(connected.length)
                                    .padStart(2, "0")}

                            </div>

                        </div>

                        <div className="pl-8 md:pl-16">

                            <span className="text-xs
                                             font-mono
                                             text-[#879281]">

                                DISCOVERED

                            </span>

                            <div className="text-[clamp(4rem,10vw,9rem)]
                                            leading-none mt-4
                                            tracking-[-0.09em]
                                            font-light
                                            tabular-nums">

                                {String(devices.length)
                                    .padStart(2, "0")}

                            </div>

                        </div>

                    </div>


                    <div className="reveal grid
                                    grid-cols-1
                                    md:grid-cols-2 gap-8">

                        <div>

                            <h3 className="text-sm
                                           mb-5
                                           text-[#a4ada0]">

                                Active connections

                            </h3>

                            <div className={panelClass}>

                                {!connected.length && (

                                    <p className="p-7
                                                  text-sm
                                                  text-[#879281]">

                                        No connected devices.

                                    </p>

                                )}

                                {connected.map(device => (

                                    <div
                                        key={device.id}
                                        className="flex
                                                   items-center
                                                   gap-4 px-5 py-5
                                                   border-b
                                                   border-white/15
                                                   last:border-b-0"
                                    >

                                        <Smartphone
                                            size={23}
                                            strokeWidth={1.3}
                                        />

                                        <div className="flex-1">

                                            <p className="text-sm">

                                                {device.name}

                                            </p>

                                            <p className="text-xs
                                                          text-[#c9d9bc]
                                                          mt-1">

                                                Online / Ready

                                            </p>

                                        </div>

                                        <button
                                            {...magnetic}
                                            onClick={() =>
                                                setPeer(device)
                                            }
                                            aria-label="Select peer"
                                            className="cursor-pointer p-2"
                                        >

                                            <ArrowUpRight size={18}/>

                                        </button>

                                        <button
                                            onClick={() =>
                                                disconnect(device)
                                            }
                                            aria-label="Disconnect"
                                            className="cursor-pointer
                                                       p-2
                                                       text-[#879281]"
                                        >

                                            <X size={17}/>

                                        </button>

                                    </div>

                                ))}

                            </div>

                        </div>


                        <div>

                            <h3 className="text-sm
                                           mb-5
                                           text-[#a4ada0]">

                                Regional devices

                            </h3>

                            <div className={panelClass}>

                                {DEVICES.map(device => (

                                    <div
                                        key={device.id}
                                        className="flex
                                                   items-center
                                                   gap-4 px-5 py-5
                                                   border-b
                                                   border-white/15
                                                   last:border-b-0"
                                    >

                                        <Smartphone
                                            size={21}
                                            strokeWidth={1.2}
                                            className="text-[#a4ada0]"
                                        />

                                        <span className="flex-1
                                                         text-sm">

                                            {device.name}

                                        </span>

                                        <span className="text-xs
                                                         text-[#879281]">

                                            {device.location}

                                        </span>

                                    </div>

                                ))}

                            </div>

                        </div>

                    </div>

                </section>


                {/* ==================================
                    MESSAGES SECTION
                ================================== */}

                <section className="pb-24">

                    <div className="section-line
                                    h-px bg-white/20 mb-7"/>

                    <div className="flex justify-between
                                    text-xs font-mono
                                    text-[#9ba496]">

                        <span>03 / COMMUNICATION</span>

                        <span>PEER TO PEER</span>

                    </div>

                    <div className="overflow-hidden mt-10">

                        <h2 className="section-title
                                       text-5xl md:text-7xl
                                       tracking-[-0.065em]">

                            Messages

                        </h2>

                    </div>


                    <div className={`reveal mt-10
                        grid grid-cols-1
                        md:grid-cols-[230px_1fr]
                        ${panelClass}`}
                    >

                        {/* CONNECTED PEERS */}

                        <aside className="border-b
                                          md:border-b-0
                                          md:border-r
                                          border-white/20
                                          p-6">

                            <p className="text-[10px]
                                          font-mono
                                          tracking-widest
                                          text-[#879281]
                                          mb-7">

                                CONNECTED PEERS

                            </p>

                            {!connected.length && (

                                <p className="text-sm
                                              leading-relaxed
                                              text-[#879281]">

                                    Connect a device to
                                    start communicating.

                                </p>

                            )}

                            {connected.map(device => (

                                <button
                                    key={device.id}
                                    onClick={() =>
                                        setPeer(device)
                                    }
                                    className={`w-full flex
                                        items-center gap-3
                                        text-left rounded-2xl
                                        p-3 mb-2 border
                                        cursor-pointer
                                        transition-colors
                                        duration-500
                                        ${peer?.id === device.id
                                            ? "border-[#c9d9bc]/40 bg-white/5"
                                            : "border-transparent hover:border-white/20"}`}
                                >

                                    <Smartphone
                                        size={19}
                                        strokeWidth={1.3}
                                    />

                                    <div>

                                        <p className="text-sm">

                                            {device.name}

                                        </p>

                                        <p className="text-[10px]
                                                      text-[#c9d9bc]
                                                      mt-1">

                                            Online

                                        </p>

                                    </div>

                                </button>

                            ))}

                        </aside>


                        {/* CHAT WINDOW */}

                        <div className="min-w-0">

                            <div className="flex
                                            justify-between
                                            items-center
                                            border-b
                                            border-white/20
                                            p-6">

                                <div>

                                    <p className="text-sm">

                                        {peer?.name ||
                                            "No peer selected"}

                                    </p>

                                    <p className="text-xs
                                                  text-[#879281]
                                                  mt-1">

                                        {peer
                                            ? "Ready"
                                            : "Not ready"}

                                    </p>

                                </div>

                                <span className={`text-xs
                                    ${peer
                                        ? "text-[#c9d9bc]"
                                        : "text-[#879281]"}`}>

                                    {peer ? "Online" : "Offline"}

                                </span>

                            </div>


                            <div
                                ref={chatRef}
                                className="h-[360px]
                                           overflow-y-auto
                                           p-6"
                            >

                                {!messages.some(
                                    m => m.peer === peer?.id
                                ) && (

                                    <div className="h-full
                                                    flex flex-col
                                                    items-center
                                                    justify-center
                                                    gap-4">

                                        <Bluetooth
                                            size={35}
                                            strokeWidth={1}
                                            className="text-[#879281]"
                                        />

                                        <p className="text-sm
                                                      text-[#879281]">

                                            {peer
                                                ? "Begin a conversation."
                                                : "Awaiting peer connection."}

                                        </p>

                                    </div>

                                )}

                                {messages.filter(
                                    m => m.peer === peer?.id
                                ).map(msg => (

                                    <div
                                        key={msg.id}
                                        className="message-bubble
                                                   flex justify-end
                                                   mb-4"
                                    >

                                        <div className="max-w-[85%]
                                                        rounded-[20px]
                                                        rounded-br-sm
                                                        border
                                                        border-[#c9d9bc]/25
                                                        bg-[#c9d9bc]/5
                                                        px-5 py-3">

                                            {msg.type === "file" && (

                                                <div className="flex
                                                                items-center
                                                                gap-2 mb-2
                                                                text-xs
                                                                text-[#c9d9bc]">

                                                    <Paperclip size={15}/>

                                                    {msg.size}

                                                </div>

                                            )}

                                            <p className="text-sm
                                                          break-words">

                                                {msg.text}

                                            </p>

                                            <p className="text-[10px]
                                                          text-[#879281]
                                                          mt-2
                                                          text-right">

                                                {msg.time} · Local demo

                                            </p>

                                        </div>

                                    </div>

                                ))}

                            </div>


                            {/* MESSAGE INPUT */}

                            <div className="border-t
                                            border-white/20
                                            p-4">

                                <div className="flex
                                                items-center
                                                gap-3">

                                    <input
                                        ref={fileRef}
                                        type="file"
                                        className="hidden"
                                        onChange={attachFile}
                                    />

                                    <button
                                        {...magnetic}
                                        disabled={!peer}
                                        onClick={() =>
                                            fileRef.current?.click()
                                        }
                                        aria-label="Attach file"
                                        className="p-3
                                                   text-[#a4ada0]
                                                   cursor-pointer
                                                   disabled:opacity-30"
                                    >

                                        <Paperclip size={20}/>

                                    </button>

                                    <input
                                        value={message}
                                        disabled={!peer}
                                        onChange={e =>
                                            setMessage(e.target.value)
                                        }
                                        onKeyDown={e => {

                                            if (e.key === "Enter") {
                                                sendMessage();
                                            }

                                        }}
                                        placeholder="Write a message..."
                                        className="flex-1 min-w-0
                                                   bg-transparent
                                                   border
                                                   border-white/20
                                                   rounded-full
                                                   px-5 py-3
                                                   text-sm
                                                   outline-none
                                                   placeholder:text-[#879281]
                                                   focus:border-[#c9d9bc]
                                                   transition-colors
                                                   duration-500
                                                   disabled:opacity-40"
                                    />

                                    <button
                                        {...magnetic}
                                        disabled={
                                            !peer || !message.trim()
                                        }
                                        onClick={sendMessage}
                                        aria-label="Send message"
                                        className="rounded-full
                                                   bg-[#c9d9bc]
                                                   text-[#111511]
                                                   p-3.5
                                                   cursor-pointer
                                                   disabled:opacity-30"
                                    >

                                        <ArrowRight size={21}/>

                                    </button>

                                </div>

                            </div>

                        </div>

                    </div>

                </section>


                {/* FOOTER */}

                <footer className="pb-10">

                    <div className="section-line
                                    h-px bg-white/20 mb-7"/>

                    <div className="flex flex-wrap
                                    justify-between gap-5
                                    text-[11px] font-mono
                                    text-[#879281]">

                        <span>

                            creAIte / Emergency connectivity

                        </span>

                        <span>

                            Region R — Simulation

                        </span>

                        <button
                            onClick={() =>
                                window.scrollTo({
                                    top: 0,
                                    behavior: "smooth"
                                })
                            }
                            className="flex items-center
                                       gap-2 cursor-pointer
                                       hover:text-white"
                        >

                            Back to top

                            <ArrowUpRight size={14}/>

                        </button>

                    </div>

                </footer>

            </main>

        </div>

    );

}
