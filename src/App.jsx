import { useState, useRef, useEffect } from 'react';
import './App.css';
// Main App component
const App = () => {
    // State variables
    const [isLoading, setIsLoading] = useState(false);
    const [asciiText, setAsciiText] = useState('');
    const [progress, setProgress] = useState(0);
    const [imageLoaded, setImageLoaded] = useState(false);
    const [originalImage, setOriginalImage] = useState(null);

    // Refs for DOM elements
    const fileInputRef = useRef(null);
    const canvasRef = useRef(null);
    const outputRef = useRef(null);

    // Set document title
    useEffect(() => {
        document.title = "Image to ASCII Art Converter";
    }, []);

    // Function to handle file selection
    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = new Image();
                img.onload = () => {
                    setOriginalImage(img);
                    setImageLoaded(true);
                    setAsciiText('');
                };
                img.src = event.target.result;
            };
            reader.readAsDataURL(file);
        }
    };

    // Function to convert image to ASCII
    const convertToAscii = () => {
        if (!originalImage) return;

        setIsLoading(true);
        setAsciiText('');
        setProgress(0);

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        // Set dimensions for the canvas
        const aspectRatio = originalImage.width / originalImage.height;
        const newWidth = 100; // Adjust for ASCII resolution
        const newHeight = newWidth / aspectRatio;
        canvas.width = newWidth;
        canvas.height = newHeight;

        ctx.drawImage(originalImage, 0, 0, newWidth, newHeight);

        const imageData = ctx.getImageData(0, 0, newWidth, newHeight);
        const data = imageData.data;
        let ascii = '';
        const grayRamp = ' .:-=+*#%@'; // Grayscale ramp, from light to dark

        // Process image data in a non-blocking way
        let pixelIndex = 0;
        const totalPixels = newWidth * newHeight;

        const processChunk = () => {
            const startTime = Date.now();
            const chunkSize = 1000;
            let chunkAscii = '';

            while (pixelIndex < totalPixels && Date.now() - startTime < 10) {
                const x = pixelIndex % newWidth;
                const y = Math.floor(pixelIndex / newWidth);
                const i = (y * newWidth + x) * 4;

                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];
                const gray = 0.2126 * r + 0.7152 * g + 0.0722 * b;
                const charIndex = Math.floor((gray / 255) * (grayRamp.length - 1));
                chunkAscii += grayRamp[charIndex];
                if (x === newWidth - 1) {
                    chunkAscii += '\n';
                }
                pixelIndex++;
            }

            setAsciiText(prev => prev + chunkAscii);
            setProgress(Math.round((pixelIndex / totalPixels) * 100));

            if (pixelIndex < totalPixels) {
                setTimeout(processChunk, 10);
            } else {
                setIsLoading(false);
            }
        };

        processChunk();
    };

    // Function to copy text to clipboard
    const copyToClipboard = () => {
        const outputElement = outputRef.current;
        if (outputElement) {
            const text = outputElement.innerText;
            if (navigator.clipboard) {
                navigator.clipboard.writeText(text).then(() => {
                    alert('ASCII art copied to clipboard!');
                }).catch(err => {
                    console.error('Could not copy text: ', err);
                });
            } else {
                // Fallback for older browsers
                const tempTextarea = document.createElement('textarea');
                tempTextarea.value = text;
                document.body.appendChild(tempTextarea);
                tempTextarea.select();
                document.execCommand('copy');
                document.body.removeChild(tempTextarea);
                alert('ASCII art copied to clipboard!');
            }
        }
    };

    // JSX for the component
    return (
        <div className="bg-zinc-900 min-h-screen text-zinc-100 p-6 font-mono flex flex-col items-center">
            <style>
                {`
                .hide-scrollbar::-webkit-scrollbar {
                    display: none;
                }
                .hide-scrollbar {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
                `}
            </style>
            <h1 className="text-4xl sm:text-5xl font-extrabold text-white mb-6 text-center">
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-green-400 to-blue-500">
                    ASCII Art
                </span>
                <span className="text-base sm:text-lg font-light block mt-2 text-zinc-400">
                    Transform your images into text art.
                </span>
            </h1>

            <div className="w-full max-w-2xl bg-zinc-800 rounded-2xl shadow-xl p-6 flex flex-col items-center">
                <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4 mb-6 w-full">
                    <button
                        onClick={() => fileInputRef.current.click()}
                        className="w-full sm:w-1/2 p-4 bg-zinc-700 hover:bg-zinc-600 transition-colors rounded-xl text-center font-bold text-lg cursor-pointer"
                    >
                        Choose Image
                    </button>
                    <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        ref={fileInputRef}
                        className="hidden"
                    />
                    <button
                        onClick={convertToAscii}
                        disabled={!imageLoaded || isLoading}
                        className={`w-full sm:w-1/2 p-4 rounded-xl text-center font-bold text-lg transition-all ${
                            !imageLoaded || isLoading
                                ? 'bg-zinc-700 text-zinc-500 cursor-not-allowed'
                                : 'bg-green-500 hover:bg-green-600 text-white'
                        }`}
                    >
                        Convert
                    </button>
                </div>

                {isLoading && (
                    <div className="w-full bg-zinc-700 rounded-full h-2.5 mb-4">
                        <div
                            className="bg-green-500 h-2.5 rounded-full transition-all duration-300 ease-out"
                            style={{ width: `${progress}%` }}
                        ></div>
                    </div>
                )}

                {imageLoaded && !isLoading && (
                    <div className="relative mb-6 rounded-xl overflow-hidden shadow-lg w-full">
                        <img
                            src={originalImage.src}
                            alt="Uploaded"
                            className="w-full h-auto object-contain rounded-xl"
                        />
                        <canvas ref={canvasRef} className="hidden" />
                    </div>
                )}

                {asciiText && (
                    <div className="w-full relative mt-4">
                        <button
                            onClick={copyToClipboard}
                            className="absolute top-2 right-2 p-2 bg-zinc-700 text-zinc-300 rounded-lg hover:bg-zinc-600 transition-colors z-10"
                        >
                            Copy
                        </button>
                        <pre
                            ref={outputRef}
                            className="text-[0.5rem] leading-none whitespace-pre overflow-auto max-h-96 w-full bg-zinc-700 text-zinc-300 p-4 rounded-xl shadow-inner hide-scrollbar"
                        >
                            {asciiText}
                        </pre>
                    </div>
                )}

                {!imageLoaded && !isLoading && !asciiText && (
                    <div className="w-full bg-zinc-700 rounded-xl p-8 text-center text-zinc-400 text-lg">
                        Select an image to get started.
                    </div>
                )}
            </div>
        </div>
    );
};

export default App;
